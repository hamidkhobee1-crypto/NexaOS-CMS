import { randomBytes } from "node:crypto";
import { chmod, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { loadEnvFile } from "../../../scripts/load-env";

const root = process.cwd();
const envPath = resolve(root, ".env");
const wranglerConfig = resolve(root, "apps/web/wrangler.jsonc");
const args = process.argv.slice(2);
const command = args[0] ?? "help";

function printHelp(): void {
  process.stdout.write(`NexaOS CLI 1.2.6\n\nCommands:\n  init                 Create a local .env file with generated secrets\n  doctor               Check local prerequisites and configuration\n  generate-install-key Generate a new one-time installation key\n  deploy               Migrate database, provision R2, set Worker secrets and deploy\n  lock-installer       Remove the one-time installation secret after setup\n  help                 Show this help\n`);
}

function run(program: string, commandArgs: string[], input?: string): void {
  const executable = process.platform === "win32" && (program === "npm" || program === "npx") ? `${program}.cmd` : program;
  const result = spawnSync(executable, commandArgs, {
    cwd: root,
    env: process.env,
    stdio: input === undefined ? "inherit" : ["pipe", "inherit", "inherit"],
    input,
    shell: process.platform === "win32",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${program} exited with status ${result.status ?? "unknown"}.`);
}

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing ${name}. Set it in .env.`);
  return value;
}

async function init(): Promise<void> {
  try {
    await readFile(envPath, "utf8");
    throw new Error(".env already exists. Edit it manually; NexaOS will not overwrite existing secrets.");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  const sessionSecret = randomBytes(48).toString("base64url");
  const rateSecret = randomBytes(48).toString("base64url");
  const installationKey = randomBytes(36).toString("base64url");
  const content = [
    "# Keep this file local. It is ignored by Git.",
    "TURSO_DATABASE_URL=",
    "TURSO_MIGRATION_AUTH_TOKEN=",
    "TURSO_RUNTIME_AUTH_TOKEN=",
    "CLOUDFLARE_API_TOKEN=",
    "CLOUDFLARE_ACCOUNT_ID=",
    `SESSION_SECRET=${sessionSecret}`,
    `RATE_LIMIT_SECRET=${rateSecret}`,
    `INSTALLATION_KEY=${installationKey}`,
    "EXTENSION_TRUSTED_PUBLIC_KEY=",
    "EXTENSION_TRUSTED_KEY_ID=",
    "",
  ].join("\n");
  await writeFile(envPath, content, { mode: 0o600, flag: "wx" });
  if (process.platform !== "win32") await chmod(envPath, 0o600);
  process.stdout.write("Created .env with unique local secrets. Fill in the Turso and Cloudflare values, then run nexa doctor.\n");
}

async function doctor(): Promise<void> {
  await loadEnvFile();
  const problems: string[] = [];
  const [nodeMajor, nodeMinor] = process.versions.node.split(".").map(Number);
  if (!Number.isFinite(nodeMajor) || !Number.isFinite(nodeMinor) || nodeMajor < 22 || (nodeMajor === 22 && nodeMinor < 22)) {
    problems.push("Node.js 22.22.0 or newer is required.");
  }
  for (const key of ["TURSO_DATABASE_URL", "TURSO_MIGRATION_AUTH_TOKEN", "TURSO_RUNTIME_AUTH_TOKEN", "CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID", "SESSION_SECRET", "RATE_LIMIT_SECRET"]) {
    if (!process.env[key]?.trim()) problems.push(`Missing ${key}.`);
  }
  if (Boolean(process.env.EXTENSION_TRUSTED_PUBLIC_KEY?.trim()) !== Boolean(process.env.EXTENSION_TRUSTED_KEY_ID?.trim())) problems.push("Set both EXTENSION_TRUSTED_PUBLIC_KEY and EXTENSION_TRUSTED_KEY_ID, or leave both empty.");
  for (const key of ["SESSION_SECRET", "RATE_LIMIT_SECRET"]) {
    const value = process.env[key] ?? "";
    if (value.length < 32) problems.push(`${key} must contain at least 32 characters.`);
  }
  const installationKey = process.env.INSTALLATION_KEY ?? "";
  if (installationKey.length > 0 && installationKey.length < 32) {
    problems.push("INSTALLATION_KEY must contain at least 32 characters when configured.");
  }
  const version = spawnSync(process.platform === "win32" ? "npx.cmd" : "npx", ["wrangler", "--version"], {
    cwd: root, env: process.env, encoding: "utf8", shell: process.platform === "win32",
  });
  if (version.status !== 0) problems.push("Wrangler is unavailable. Run npm install first.");
  if (problems.length) {
    process.stderr.write(`Configuration check failed:\n${problems.map((item) => `- ${item}`).join("\n")}\n`);
    process.exitCode = 1;
    return;
  }
  process.stdout.write(`Configuration checks passed. Node ${process.versions.node}. ${version.stdout.trim()}\n`);
}

async function generateInstallKey(): Promise<void> {
  await loadEnvFile();
  const newKey = randomBytes(36).toString("base64url");
  let content: string;
  try {
    content = await readFile(envPath, "utf8");
  } catch {
    throw new Error("Run nexa init first.");
  }
  const line = `INSTALLATION_KEY=${newKey}`;
  const updated = /^INSTALLATION_KEY=.*$/m.test(content)
    ? content.replace(/^INSTALLATION_KEY=.*$/m, line)
    : `${content.trimEnd()}\n${line}\n`;
  await writeFile(envPath, updated, { mode: 0o600 });
  process.stdout.write("A new installation key was saved in the local .env file. Keep it private; it is required once in the browser installer.\n");
}

function ensureR2Bucket(): void {
  const executable = process.platform === "win32" ? "npx.cmd" : "npx";
  const list = spawnSync(executable, ["wrangler", "r2", "bucket", "list"], {
    cwd: root, env: process.env, encoding: "utf8", shell: process.platform === "win32",
  });
  if (list.error) throw list.error;
  if (list.status !== 0) throw new Error("Could not list R2 buckets. Verify the Cloudflare API token has R2 bucket read and write permissions.");
  if (!String(list.stdout).includes("nexaos-media")) run("npx", ["wrangler", "r2", "bucket", "create", "nexaos-media"]);
}

async function deploy(): Promise<void> {
  await loadEnvFile();
  const databaseUrl = required("TURSO_DATABASE_URL");
  required("TURSO_MIGRATION_AUTH_TOKEN");
  required("TURSO_RUNTIME_AUTH_TOKEN");
  required("CLOUDFLARE_API_TOKEN");
  required("CLOUDFLARE_ACCOUNT_ID");
  const sessionSecret = required("SESSION_SECRET");
  const rateLimitSecret = required("RATE_LIMIT_SECRET");
  if (sessionSecret.length < 32 || rateLimitSecret.length < 32) {
    throw new Error("SESSION_SECRET and RATE_LIMIT_SECRET must contain at least 32 characters.");
  }
  if (!databaseUrl.startsWith("libsql://") && !databaseUrl.startsWith("https://")) {
    throw new Error("TURSO_DATABASE_URL must use libsql:// or https://.");
  }
  const extensionPublicKey = process.env.EXTENSION_TRUSTED_PUBLIC_KEY?.trim() ?? "";
  const extensionKeyId = process.env.EXTENSION_TRUSTED_KEY_ID?.trim() ?? "";
  if (Boolean(extensionPublicKey) !== Boolean(extensionKeyId)) throw new Error("Set both EXTENSION_TRUSTED_PUBLIC_KEY and EXTENSION_TRUSTED_KEY_ID, or leave both empty.");
  run("npm", ["run", "typecheck"]);
  run("npm", ["test"]);
  run("npm", ["run", "security:check"]);
  run("npm", ["run", "build"]);
  const status = spawnSync(process.platform === "win32" ? "npx.cmd" : "npx", ["tsx", "scripts/deployment-status.ts"], { cwd: root, env: process.env, encoding: "utf8", shell: process.platform === "win32" });
  if (status.status !== 0) throw new Error("Could not verify the installation state. Refusing to deploy.");
  const installed = status.stdout.includes("installed=true");
  run("npm", ["run", "db:migrate"]);
  ensureR2Bucket();
  const secrets: Record<string, string> = {
    DB_URL: databaseUrl,
    DB_AUTH_TOKEN: required("TURSO_RUNTIME_AUTH_TOKEN"),
    SESSION_SECRET: required("SESSION_SECRET"),
    RATE_LIMIT_SECRET: required("RATE_LIMIT_SECRET"),
  };
  if (extensionPublicKey && extensionKeyId) {
    secrets.EXTENSION_TRUSTED_PUBLIC_KEY = extensionPublicKey;
    secrets.EXTENSION_TRUSTED_KEY_ID = extensionKeyId;
  }
  if (!installed) {
    const installationKey = required("INSTALLATION_KEY");
    if (installationKey.length < 32) throw new Error("INSTALLATION_KEY must contain at least 32 characters.");
    secrets.INSTALLATION_KEY = installationKey;
  }
  for (const [name, value] of Object.entries(secrets)) {
    run("npx", ["wrangler", "secret", "put", name, "--config", "apps/web/wrangler.jsonc"], `${value}\n`);
  }
  run("npx", ["wrangler", "deploy", "--config", "apps/web/wrangler.jsonc"]);
}

async function lockInstaller(): Promise<void> {
  await loadEnvFile();
  required("CLOUDFLARE_API_TOKEN");
  required("CLOUDFLARE_ACCOUNT_ID");
  run("npx", ["wrangler", "secret", "delete", "INSTALLATION_KEY", "--config", "apps/web/wrangler.jsonc"]);
  let content = await readFile(envPath, "utf8");
  content = content.replace(/^INSTALLATION_KEY=.*(?:\r?\n|$)/m, "");
  await writeFile(envPath, content, { mode: 0o600 });
  if (process.platform !== "win32") await chmod(envPath, 0o600);
  process.stdout.write("The installation secret was removed from the Worker and local .env. Remove the matching GitHub Actions secret manually if it was added.\n");
}

try {
  switch (command) {
    case "init": await init(); break;
    case "doctor": await doctor(); break;
    case "generate-install-key": await generateInstallKey(); break;
    case "deploy": await deploy(); break;
    case "lock-installer": await lockInstaller(); break;
    case "help": printHelp(); break;
    default: printHelp(); process.exitCode = 2;
  }
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : "NexaOS CLI failed."}\n`);
  process.exitCode = 1;
}
