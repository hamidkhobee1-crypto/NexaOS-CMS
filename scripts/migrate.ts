import { resolve } from "node:path";
import { loadEnvFile } from "./load-env";
import { runMigrations } from "../packages/database/src/migrations";

await loadEnvFile();
const url = process.env.TURSO_DATABASE_URL;
const token = process.env.TURSO_MIGRATION_AUTH_TOKEN;
if (!url || !token) {
  throw new Error("Set TURSO_DATABASE_URL and TURSO_MIGRATION_AUTH_TOKEN in .env before running migrations.");
}
const directory = resolve(process.cwd(), "packages/database/migrations");
const applied = await runMigrations(url, token, directory);
if (applied.length === 0) {
  process.stdout.write("Database schema is already current.\n");
} else {
  process.stdout.write(`Applied migrations: ${applied.join(", ")}\n`);
}
