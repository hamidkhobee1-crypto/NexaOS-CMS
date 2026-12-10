import { createClient } from "@tursodatabase/serverless/compat";
import { loadEnvFile } from "./load-env";

await loadEnvFile();
const url = process.env.TURSO_DATABASE_URL;
const token = process.env.TURSO_MIGRATION_AUTH_TOKEN;
if (!url || !token) throw new Error("Database migration credentials are required to inspect deployment state.");
const db = createClient({ url, authToken: token });
let installed = false;
try {
  await db.execute({ sql: "PRAGMA foreign_keys = ON", args: [] });
  const result = await db.execute({ sql: "SELECT id FROM system_installation WHERE id = 1", args: [] });
  installed = result.rows.length > 0;
} catch (error) {
  const message = error instanceof Error ? error.message : "Database check failed.";
  if (!/no such table|does not exist/i.test(message)) throw error;
}
const output = `installed=${installed}\n`;
process.stdout.write(output);
if (process.env.GITHUB_OUTPUT) {
  const { appendFile } = await import("node:fs/promises");
  await appendFile(process.env.GITHUB_OUTPUT, output);
}
db.close();
