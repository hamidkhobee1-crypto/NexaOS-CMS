import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { createClient } from "@tursodatabase/serverless/compat";
import { splitSqlStatements } from "./sql-splitter";

interface MigrationRow extends Record<string, unknown> {
  migration_id: string;
  checksum_sha256: string;
}


export async function runMigrations(databaseUrl: string, authToken: string, migrationsDirectory: string): Promise<string[]> {
  if (!databaseUrl.startsWith("libsql://") && !databaseUrl.startsWith("https://")) {
    throw new Error("TURSO_DATABASE_URL must use libsql:// or https://.");
  }
  if (authToken.length < 20) throw new Error("Migration token is missing or invalid.");

  const db = createClient({ url: databaseUrl, authToken });
  const applied: string[] = [];
  try {
    await db.execute({ sql: "PRAGMA foreign_keys = ON", args: [] });
    const pragma = await db.execute({ sql: "PRAGMA foreign_keys", args: [] });
    if (Number((pragma.rows[0] as unknown as { foreign_keys?: number } | undefined)?.foreign_keys ?? 0) !== 1) {
      throw new Error("Turso foreign key enforcement could not be enabled.");
    }
    await db.execute({
      sql: `CREATE TABLE IF NOT EXISTS migration_ledger (
        migration_id TEXT PRIMARY KEY,
        checksum_sha256 TEXT NOT NULL,
        applied_at INTEGER NOT NULL
      )`,
      args: [],
    });

    const files = (await readdir(migrationsDirectory)).filter((file) => /^\d{4}_[a-z0-9_]+\.sql$/.test(file)).sort();
    for (const file of files) {
      const source = await readFile(join(migrationsDirectory, file), "utf8");
      const checksum = createHash("sha256").update(source).digest("hex");
      const existing = await db.execute({
        sql: "SELECT migration_id, checksum_sha256 FROM migration_ledger WHERE migration_id = ?",
        args: [file],
      });
      const row = existing.rows[0] as unknown as MigrationRow | undefined;
      if (row) {
        if (row.checksum_sha256 !== checksum) {
          throw new Error(`Applied migration was modified: ${file}. Create a new migration instead.`);
        }
        continue;
      }

      const statements = splitSqlStatements(source);
      if (statements.length === 0) throw new Error(`Migration is empty: ${file}`);
      const transactionFragment = /^\s*(?:BEGIN|COMMIT|ROLLBACK|END)\b/i;
      if (statements.some((sql) => transactionFragment.test(sql))) {
        throw new Error(
          `Migration contains explicit transaction control, which is invalid inside an atomic batch: ${file}`,
        );
      }
      const batch = [
        ...statements.map((sql) => ({ sql, args: [] as Array<string | number> })),
        {
          sql: "INSERT INTO migration_ledger (migration_id, checksum_sha256, applied_at) VALUES (?, ?, ?)",
          args: [file, checksum, Date.now()],
        },
      ];
      await db.batch(batch, "immediate");
      applied.push(file);
    }
  } finally {
    db.close();
  }
  return applied;
}
