const MAX_MEDIA_OBJECTS = 500;
const MAX_MEDIA_BYTES = 32 * 1024 * 1024;
const MAX_MANIFEST_BYTES = 16 * 1024 * 1024;
const MAX_ARCHIVE_BYTES = 48 * 1024 * 1024;

const encoder = new TextEncoder();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function write16(view: DataView, offset: number, value: number): void { view.setUint16(offset, value, true); }
function write32(view: DataView, offset: number, value: number): void { view.setUint32(offset, value >>> 0, true); }

function createStoredZip(files: Record<string, Uint8Array>): Uint8Array {
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let localOffset = 0;
  const names = Object.keys(files);
  if (names.length > 65_535) throw new Error("Backup archive contains too many entries.");

  for (const name of names) {
    const nameBytes = encoder.encode(name);
    const data = files[name];
    if (nameBytes.length > 65_535 || data.byteLength > 0xffffffff || localOffset > 0xffffffff) throw new Error("Backup archive exceeds ZIP format limits.");
    const checksum = crc32(data);
    const local = new Uint8Array(30 + nameBytes.length);
    const localView = new DataView(local.buffer);
    write32(localView, 0, 0x04034b50); write16(localView, 4, 20); write16(localView, 6, 0x0800);
    write16(localView, 8, 0); write16(localView, 10, 0); write16(localView, 12, 0);
    write32(localView, 14, checksum); write32(localView, 18, data.byteLength); write32(localView, 22, data.byteLength);
    write16(localView, 26, nameBytes.length); write16(localView, 28, 0); local.set(nameBytes, 30);
    localParts.push(local, data);

    const central = new Uint8Array(46 + nameBytes.length);
    const centralView = new DataView(central.buffer);
    write32(centralView, 0, 0x02014b50); write16(centralView, 4, 20); write16(centralView, 6, 20);
    write16(centralView, 8, 0x0800); write16(centralView, 10, 0); write16(centralView, 12, 0); write16(centralView, 14, 0);
    write32(centralView, 16, checksum); write32(centralView, 20, data.byteLength); write32(centralView, 24, data.byteLength);
    write16(centralView, 28, nameBytes.length); write16(centralView, 30, 0); write16(centralView, 32, 0);
    write16(centralView, 34, 0); write16(centralView, 36, 0); write32(centralView, 38, 0); write32(centralView, 42, localOffset);
    central.set(nameBytes, 46); centralParts.push(central);
    localOffset += local.byteLength + data.byteLength;
  }

  const centralSize = centralParts.reduce((sum, part) => sum + part.byteLength, 0);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  write32(endView, 0, 0x06054b50); write16(endView, 4, 0); write16(endView, 6, 0);
  write16(endView, 8, names.length); write16(endView, 10, names.length);
  write32(endView, 12, centralSize); write32(endView, 16, localOffset); write16(endView, 20, 0);
  const output = new Uint8Array(localOffset + centralSize + end.byteLength);
  let offset = 0;
  for (const part of [...localParts, ...centralParts, end]) { output.set(part, offset); offset += part.byteLength; }
  return output;
}

export interface BackupObjectBucket {
  get(key: string): Promise<{ body: ReadableStream<Uint8Array>; size: number } | null>;
}

interface MediaRecord {
  id: string;
  object_key: string;
  filename: string;
  mime_type: string;
  byte_size: number;
  sha256: string;
}

interface SiteExport {
  format: string;
  formatVersion: number;
  generatedAt: string;
  site: unknown;
  tables: Record<string, unknown[]>;
  exclusions: string[];
}

function safeArchiveFilename(filename: string): string {
  const leaf = filename.split(/[\\/]/).pop() ?? "file";
  const normalized = leaf.normalize("NFKC").replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-").replace(/^\\.+/, "").slice(0, 100);
  return normalized || "file";
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
}

function collectMedia(exportData: SiteExport): MediaRecord[] {
  const records: MediaRecord[] = [];
  for (const tableName of ["media_assets", "media_files"]) {
    for (const value of exportData.tables[tableName] ?? []) {
      if (!value || typeof value !== "object") throw new Error("Invalid media metadata in site export.");
      const row = value as Partial<MediaRecord>;
      if (typeof row.id !== "string" || !/^[0-9a-f-]{36}$/i.test(row.id) || typeof row.object_key !== "string" || typeof row.filename !== "string" ||
          typeof row.mime_type !== "string" || !Number.isSafeInteger(row.byte_size) || Number(row.byte_size) < 1 ||
          typeof row.sha256 !== "string" || !/^[a-f0-9]{64}$/i.test(row.sha256)) {
        throw new Error("Media metadata is incomplete; a verified media backup cannot be created.");
      }
      records.push(row as MediaRecord);
    }
  }
  if (records.length > MAX_MEDIA_OBJECTS) throw new Error(`Media backup object limit exceeded (maximum ${MAX_MEDIA_OBJECTS}).`);
  return records;
}

export async function createSiteBackupArchive(
  exportData: SiteExport,
  bucket: BackupObjectBucket,
  siteId: string,
): Promise<{ bytes: Uint8Array; mediaCount: number; mediaBytes: number }> {
  if (!siteId || siteId.length > 128) throw new Error("Invalid site identifier.");
  if (exportData.format !== "nexaos-site-export" || exportData.formatVersion !== 1) throw new Error("Unsupported site export format or version.");
  if (!exportData.site || typeof exportData.site !== "object" || (exportData.site as { id?: unknown }).id !== siteId) {
    throw new Error("Site export identity does not match the active site.");
  }
  const records = collectMedia(exportData);
  const entries: Record<string, Uint8Array> = {};
  const seenIds = new Set<string>();
  const seenObjectKeys = new Set<string>();
  for (const record of records) {
    if (seenIds.has(record.id) || seenObjectKeys.has(record.object_key)) throw new Error("Duplicate media identity or storage key in site export.");
    seenIds.add(record.id);
    seenObjectKeys.add(record.object_key);
  }
  let totalBytes = 0;

  for (const record of records) {
    const keyParts = record.object_key.split("/");
    const imageKey = keyParts.length === 3 && keyParts[0] === siteId && keyParts[1] === record.id;
    const documentKey = keyParts.length === 4 && keyParts[0] === siteId && keyParts[1] === "files" && keyParts[2] === record.id;
    if ((!imageKey && !documentKey) || keyParts.some((part) => !part || part === ".." || part === ".")) {
      throw new Error("Media object key is outside the active site's storage namespace.");
    }
    if (record.byte_size > 12 * 1024 * 1024) throw new Error("A media object exceeds the supported backup object size.");
    totalBytes += record.byte_size;
    if (totalBytes > MAX_MEDIA_BYTES) throw new Error(`Media backup size limit exceeded (maximum ${MAX_MEDIA_BYTES} bytes).`);

    const object = await bucket.get(record.object_key);
    if (!object || object.size !== record.byte_size) throw new Error(`Media object is missing or has an unexpected size: ${record.id}`);
    const reader = object.body.getReader();
    const chunks: Uint8Array[] = [];
    let length = 0;
    try {
      while (true) {
        const next = await reader.read();
        if (next.done) break;
        chunks.push(next.value);
        length += next.value.byteLength;
        if (length > record.byte_size) throw new Error("Media object stream exceeded its declared size.");
      }
    } finally {
      reader.releaseLock();
    }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    if (bytes.byteLength !== record.byte_size) throw new Error(`Media object stream is incomplete: ${record.id}`);
    const digest = toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)));
    if (digest.toLowerCase() !== record.sha256.toLowerCase()) throw new Error(`Media object checksum mismatch: ${record.id}`);
    const folder = imageKey ? "images" : "files";
    entries[`media/${folder}/${record.id}/${safeArchiveFilename(record.filename)}`] = bytes;
  }

  const manifest = {
    ...exportData,
    exclusions: exportData.exclusions.filter((item) => !item.includes("Media object bytes are not included")),
    mediaBackup: { objectCount: records.length, totalBytes, checksum: "SHA-256 verified before packaging" },
  };
  const manifestBytes = encoder.encode(JSON.stringify(manifest, null, 2));
  if (manifestBytes.byteLength > MAX_MANIFEST_BYTES) throw new Error(`Backup manifest exceeds the supported size (maximum ${MAX_MANIFEST_BYTES} bytes).`);
  entries["manifest.json"] = manifestBytes;
  const bytes = createStoredZip(entries);
  if (bytes.byteLength > MAX_ARCHIVE_BYTES) throw new Error(`Backup archive exceeds the supported size (maximum ${MAX_ARCHIVE_BYTES} bytes).`);
  return { bytes, mediaCount: records.length, mediaBytes: totalBytes };
}
