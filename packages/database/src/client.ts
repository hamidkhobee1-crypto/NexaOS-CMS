import { createClient } from "@tursodatabase/serverless/compat";
import type { RuntimeEnv } from "../../core/src/env";

export type DatabaseClient = ReturnType<typeof createClient>;

export async function createDatabase(env: RuntimeEnv): Promise<DatabaseClient> {
  if (!env.DB_URL || !env.DB_AUTH_TOKEN) {
    throw new Error("Database configuration is missing.");
  }
  const db = createClient({ url: env.DB_URL, authToken: env.DB_AUTH_TOKEN });
  try {
    await db.execute({ sql: "PRAGMA foreign_keys = ON", args: [] });
    const check = await db.execute({ sql: "PRAGMA foreign_keys", args: [] });
    const enabled = Number((check.rows[0] as unknown as { foreign_keys?: number } | undefined)?.foreign_keys ?? 0) === 1;
    if (!enabled) throw new Error("Turso foreign key enforcement is not enabled for this connection.");
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

export async function queryRows<T extends object>(
  db: DatabaseClient,
  sql: string,
  args: Array<string | number | null> = [],
): Promise<T[]> {
  const result = await db.execute({ sql, args });
  return result.rows as unknown as T[];
}

export async function queryOne<T extends object>(
  db: DatabaseClient,
  sql: string,
  args: Array<string | number | null> = [],
): Promise<T | null> {
  const rows = await queryRows<T>(db, sql, args);
  return rows[0] ?? null;
}
