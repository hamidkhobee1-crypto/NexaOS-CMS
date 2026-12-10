import { createDatabase, queryOne } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";

export async function loader({ context }: { context: unknown }) {
  try {
    const env = getRuntimeEnv(context);
    const db = await createDatabase(env);
    try {
      await queryOne<{ value: number }>(db, "SELECT 1 AS value");
      return Response.json({ status: "ok", database: "ok", product: "nexaos" });
    } finally {
      db.close();
    }
  } catch {
    return Response.json({ status: "degraded", database: "unavailable" }, { status: 503 });
  }
}
