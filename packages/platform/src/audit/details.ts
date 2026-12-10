/** Safely formats audit payloads for text-only presentation in the admin UI. */
export function formatAuditDetails(raw: string): string {
  try {
    const parsed: unknown = JSON.parse(raw);
    return JSON.stringify(parsed, null, 2) ?? "{}";
  } catch {
    return "جزئیات ثبت‌شده قابل خواندن نیست.";
  }
}
