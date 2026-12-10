import { access, readFile, writeFile } from "node:fs/promises";

const packageDirectory = new URL("../node_modules/@react-router/dev/", import.meta.url);
const packageJsonUrl = new URL("package.json", packageDirectory);
let packageJson;
try {
  packageJson = JSON.parse(await readFile(packageJsonUrl, "utf8"));
} catch (error) {
  if (error instanceof Error && "code" in error && error.code === "ENOENT") {
    process.stdout.write("Skipping React Router patch during an internal dependency refresh.\n");
    process.exit(0);
  }
  throw error;
}

if (packageJson.name !== "@react-router/dev" || packageJson.version !== "8.5.4") {
  throw new Error("NexaOS compatibility patch expects @react-router/dev 8.5.4.");
}

const moduleDirectory = new URL("module-sync-enabled/", packageDirectory);
const entryUrl = new URL("index.mjs", moduleDirectory);
try {
  await access(entryUrl);
  process.stdout.write("React Router module-sync entry is present.\n");
} catch (error) {
  if (!(error instanceof Error) || !("code" in error) || error.code !== "ENOENT") throw error;
  await Promise.all([
    access(new URL("true.mjs", moduleDirectory)),
    access(new URL("false.cjs", moduleDirectory)),
  ]);
  const source = [
    'import { createRequire } from "node:module";',
    "const nodeRequire = createRequire(import.meta.url);",
    'const moduleSyncEnabled = nodeRequire("#module-sync-enabled").default;',
    "export { moduleSyncEnabled };",
    "",
  ].join("\n");
  await writeFile(entryUrl, source, { flag: "wx" });
  process.stdout.write("Restored the published React Router module-sync entry from its official package shim.\n");
}
