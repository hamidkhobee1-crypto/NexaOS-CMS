import { createDatabase } from "../../database/src/client";
import type { RuntimeEnv } from "./env";

export async function writeAuditEvent(
  env: RuntimeEnv,
  input: {
    actorUserId: string | null;
    action: string;
    targetType: string;
    targetId?: string | null;
    requestId?: string | null;
    details?: Record<string, string | number | boolean | null>;
  },
): Promise<void> {
  const db = await createDatabase(env);
  try {
    await db.execute({
      sql: `INSERT INTO audit_events
        (id, actor_user_id, action, target_type, target_id, request_id, details_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        crypto.randomUUID(), input.actorUserId, input.action, input.targetType,
        input.targetId ?? null, input.requestId ?? null,
        JSON.stringify(input.details ?? {}), Date.now(),
      ],
    });
  } finally {
    db.close();
  }
}
