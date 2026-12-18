// Media object bytes live directly in Turso (BLOB storage) — there is no external
// object store and no R2 binding. Uploads and deletes run in the same atomic batch
// as the metadata rows, so metadata and bytes can never diverge.
import type { DatabaseClient } from "../../../database/src/client";

export interface StoredMediaObject {
  data: Uint8Array;
  byteSize: number;
}

type RawCellValue = null | string | number | bigint | boolean | ArrayBuffer | Uint8Array | Date;

function toBytes(value: RawCellValue | undefined): Uint8Array | null {
  if (value == null) return null;
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  return null;
}

const UPSERT_SQL = `INSERT INTO media_object_bytes (object_key, data, byte_size, updated_at) VALUES (?, ?, ?, ?)
  ON CONFLICT(object_key) DO UPDATE SET data = excluded.data, byte_size = excluded.byte_size, updated_at = excluded.updated_at`;

/** Batch-ready statement that stores media bytes next to the metadata insert. */
export function mediaObjectUpsertStatement(
  objectKey: string,
  bytes: Uint8Array,
  updatedAt: number,
): { sql: string; args: Array<string | number | Uint8Array> } {
  return { sql: UPSERT_SQL, args: [objectKey, bytes, bytes.byteLength, updatedAt] };
}

export async function getMediaObject(db: DatabaseClient, objectKey: string): Promise<StoredMediaObject | null> {
  const result = await db.execute({
    sql: "SELECT data, byte_size FROM media_object_bytes WHERE object_key = ?",
    args: [objectKey],
  });
  const row = result.rows[0] as { data?: RawCellValue; byte_size?: number | string | bigint } | undefined;
  const data = toBytes(row?.data);
  if (!row || !data || data.byteLength === 0) return null;
  return { data, byteSize: Number(row.byte_size ?? data.byteLength) };
}

export async function deleteMediaObject(db: DatabaseClient, objectKey: string): Promise<void> {
  await db.execute({ sql: "DELETE FROM media_object_bytes WHERE object_key = ?", args: [objectKey] });
}

/** Response-ready body: reuse the row's own ArrayBuffer when it is a clean view, otherwise copy once. */
export function mediaObjectBody(object: StoredMediaObject): ArrayBuffer {
  if (object.data.byteOffset === 0 && object.data.buffer.byteLength === object.data.byteLength) {
    return object.data.buffer as ArrayBuffer;
  }
  const copy = new ArrayBuffer(object.data.byteLength);
  new Uint8Array(copy).set(object.data);
  return copy;
}
