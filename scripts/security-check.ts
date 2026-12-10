import { readdir, readFile, stat } from "node:fs/promises";
import { join, resolve } from "node:path";

const roots = ["apps", "packages", "workers", "tools", "scripts"];
const sourceExtensions = new Set([".ts", ".tsx", ".js", ".mjs"]);
const forbidden: Array<{ label: string; pattern: RegExp }> = [
  { label: "dynamic code execution via eval", pattern: /\beval\s*\(/ },
  { label: "dynamic code execution via Function constructor", pattern: /\bnew\s+Function\s*\(/ },
  { label: "unsafe HTML injection API", pattern: /\b dangerouslySetInnerHTML\b|\.innerHTML\s*=/ },
];

async function walk(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(path));
    else files.push(path);
  }
  return files;
}

const failures: string[] = [];
for (const root of roots) {
  const full = resolve(root);
  if ((await stat(full)).isDirectory() === false) continue;
  for (const file of await walk(full)) {
    const extension = file.slice(file.lastIndexOf("."));
    if (!sourceExtensions.has(extension)) continue;
    const source = await readFile(file, "utf8");
    for (const rule of forbidden) {
      if (rule.pattern.test(source)) failures.push(`${file}: ${rule.label}`);
    }
  }
}

const ignore = await readFile(resolve(".gitignore"), "utf8");
if (!/^\.env$/m.test(ignore) || !/^\.dev\.vars$/m.test(ignore)) failures.push(".gitignore must exclude .env and .dev.vars.");
const wrangler = await readFile(resolve("apps/web/wrangler.jsonc"), "utf8");
if (/DB_AUTH_TOKEN|SESSION_SECRET|RATE_LIMIT_SECRET|INSTALLATION_KEY/.test(wrangler)) {
  failures.push("Worker secrets must not be stored in wrangler.jsonc.");
}
const identity = await readFile(resolve("packages/core/src/identity.ts"), "utf8");
if (!identity.includes('creator: "Dr.Hamid"')) failures.push("Product creator identity must be Dr.Hamid.");

if (failures.length) {
  process.stderr.write(`Security checks failed:\n${failures.map((item) => `- ${item}`).join("\n")}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write("Static security checks passed. This is not a penetration test.\n");
}
