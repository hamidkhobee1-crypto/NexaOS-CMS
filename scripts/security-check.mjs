import { readdir, readFile, stat } from "node:fs/promises";
import { resolve, extname, join } from "node:path";

const roots = ["apps", "packages", "workers", "tools", "scripts"];
const allowedExtensions = new Set([".ts", ".tsx", ".js", ".mjs"]);
const forbidden = [
  ["dynamic code execution via eval", /\beval\s*\(/],
  ["dynamic code execution via Function constructor", /\bnew\s+Function\s*\(/],
  ["unsafe HTML injection API", /\.innerHTML\s*=/],
];

async function walk(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(path));
    else if (allowedExtensions.has(extname(path))) files.push(path);
  }
  return files;
}

const failures = [];
for (const root of roots) {
  const path = resolve(root);
  if (!(await stat(path).catch(() => null))) continue;
  for (const file of await walk(path)) {
    const source = await readFile(file, "utf8");
    for (const [label, pattern] of forbidden) {
      if (pattern.test(source)) failures.push(`${file}: ${label}`);
    }
  }
}

const gitignore = await readFile(".gitignore", "utf8");
if (!/^\.env$/m.test(gitignore) || !/^\.dev\.vars$/m.test(gitignore)) failures.push(".gitignore must exclude .env and .dev.vars.");
const wrangler = await readFile("apps/web/wrangler.jsonc", "utf8");
if (/DB_AUTH_TOKEN|SESSION_SECRET|RATE_LIMIT_SECRET|INSTALLATION_KEY|MIGRATION_AUTH_TOKEN/.test(wrangler)) {
  failures.push("Secrets must not be stored in wrangler.jsonc.");
}
const identity = await readFile("packages/core/src/identity.ts", "utf8");
if (!identity.includes('creator: "Dr.Hamid"')) failures.push("Product creator identity must be Dr.Hamid.");
const routeSourceFiles = (await walk("apps/web/app/routes")).filter((file) => file.endsWith(".ts") || file.endsWith(".tsx"));
for (const file of routeSourceFiles) {
  const source = await readFile(file, "utf8");
  if (/request\.formData\s*\(/.test(source)) failures.push(`${file}: use the bounded URL-encoded form parser instead of unbounded formData().`);
}
const logoutSource = await readFile("apps/web/app/routes/logout.ts", "utf8");
if (!logoutSource.includes("assertSameOrigin(request)")) failures.push("Logout must always enforce same-origin validation.");
const migrationFiles = (await readdir("packages/database/migrations")).filter((name) => /^\d{4}_[a-z0-9_]+\.sql$/.test(name));
if (migrationFiles.length === 0) failures.push("At least one ordered database migration is required.");

if (failures.length) {
  process.stderr.write(`Static security checks failed:\n${failures.map((item) => `- ${item}`).join("\n")}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write("Static security checks passed. This check is not a penetration test.\n");
}
