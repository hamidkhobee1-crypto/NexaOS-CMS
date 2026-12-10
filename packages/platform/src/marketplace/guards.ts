import { queryOne, type DatabaseClient } from "../../../database/src/client";
export async function isExtensionActive(db: DatabaseClient, siteId: string, extensionId: string): Promise<boolean> {
  const row = await queryOne<{ status: string }>(db, "SELECT status FROM installed_extensions WHERE site_id = ? AND extension_id = ? LIMIT 1", [siteId, extensionId]);
  return row?.status === "active";
}
export async function requireExtensionActive(db: DatabaseClient, siteId: string, extensionId: string): Promise<void> {
  if (!await isExtensionActive(db, siteId, extensionId)) throw new Response("این ماژول نصب یا فعال نشده است. از بازار ماژول‌ها آن را فعال کنید.", { status: 403 });
}
