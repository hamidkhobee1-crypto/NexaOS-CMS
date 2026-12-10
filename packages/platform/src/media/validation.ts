export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_DOCUMENT_BYTES = 12 * 1024 * 1024;

export type AllowedImageMime = "image/jpeg" | "image/png" | "image/gif" | "image/webp";
export type AllowedDocumentMime = "application/pdf" | "text/plain" | "text/csv";

export function detectImageMime(bytes: Uint8Array): AllowedImageMime | null {
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) return "image/png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 6) {
    const signature = String.fromCharCode(...bytes.subarray(0, 6));
    if (signature === "GIF87a" || signature === "GIF89a") return "image/gif";
  }
  if (bytes.length >= 12 && String.fromCharCode(...bytes.subarray(0, 4)) === "RIFF" && String.fromCharCode(...bytes.subarray(8, 12)) === "WEBP") return "image/webp";
  return null;
}

export function detectDocumentMime(bytes: Uint8Array, declaredMime: string, filename: string): AllowedDocumentMime | null {
  const extension = filename.toLowerCase().split(".").pop() ?? "";
  if (declaredMime === "application/pdf" && extension === "pdf" && bytes.length >= 5 && new TextDecoder().decode(bytes.subarray(0, 5)) === "%PDF-") return "application/pdf";
  if ((declaredMime === "text/plain" && extension === "txt") || (declaredMime === "text/csv" && extension === "csv")) {
    try {
      const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      if (!text.includes("\0") && !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text)) return declaredMime;
    } catch {
      return null;
    }
  }
  return null;
}

export function safeUploadFilename(filename: string, fallback = "upload"): string {
  const last = filename.split(/[\\/]/).pop() ?? fallback;
  const normalized = last.normalize("NFKC").replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-").replace(/^\.+/, "").slice(0, 100);
  return normalized || fallback;
}
