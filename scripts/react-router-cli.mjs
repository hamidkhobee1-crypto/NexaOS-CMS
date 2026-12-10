import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const cliPath = fileURLToPath(new URL("../node_modules/@react-router/dev/bin.cjs", import.meta.url));
const result = spawnSync(
  process.execPath,
  ["--no-experimental-require-module", cliPath, ...process.argv.slice(2)],
  { cwd: process.cwd(), env: process.env, stdio: "inherit" },
);

if (result.error) throw result.error;
if (result.signal) {
  process.stderr.write(`React Router CLI terminated by signal ${result.signal}.\n`);
  process.exitCode = 1;
} else {
  process.exitCode = result.status ?? 1;
}
