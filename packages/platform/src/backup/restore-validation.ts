const MAX_ARCHIVE_BYTES = 48 * 1024 * 1024;
const MAX_MANIFEST_BYTES = 16 * 1024 * 1024;
const MAX_MEDIA_BYTES = 32 * 1024 * 1024;
const MAX_MEDIA_OBJECTS = 500;
const decoder = new TextDecoder("utf-8", { fatal: true });

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function read16(view: DataView, offset: number): number { return view.getUint16(offset, true); }
function read32(view: DataView, offset: number): number { return view.getUint32(offset, true); }

function parseStoredZip(input: Uint8Array): Map<string, Uint8Array> {
  if (input.byteLength < 22 || input.byteLength > MAX_ARCHIVE_BYTES) throw new Error("Backup archive size is outside the supported range.");
  const view = new DataView(input.buffer, input.byteOffset, input.byteLength);
  const files = new Map<string, Uint8Array>();
  let offset = 0;
  let totalExpanded = 0;
  while (offset + 4 <= input.byteLength && read32(view, offset) === 0x04034b50) {
    if (offset + 30 > input.byteLength) throw new Error("Backup ZIP local header is truncated.");
    if (files.size >= MAX_MEDIA_OBJECTS + 1) throw new Error("Backup ZIP contains too many entries.");
    const flags = read16(view, offset + 6);
    const method = read16(view, offset + 8);
    const checksum = read32(view, offset + 14);
    const compressedSize = read32(view, offset + 18);
    const uncompressedSize = read32(view, offset + 22);
    const nameLength = read16(view, offset + 26);
    const extraLength = read16(view, offset + 28);
    if (flags !== 0x0800 || method !== 0 || compressedSize !== uncompressedSize) throw new Error("Unsupported ZIP flags or compression method; only verified stored entries are accepted.");
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLength + extraLength;
    const dataEnd = dataStart + compressedSize;
    if (!nameLength || dataStart > input.byteLength || dataEnd > input.byteLength) throw new Error("Backup ZIP entry is truncated.");
    let name: string;
    try { name = decoder.decode(input.subarray(nameStart, nameStart + nameLength)); }
    catch { throw new Error("Backup ZIP contains an invalid entry name."); }
    if (name.startsWith("/") || name.includes("\\") || name.split("/").some((part) => part === ".." || part === "." || part === "")) {
      throw new Error("Backup ZIP contains an unsafe entry path.");
    }
    if (files.has(name)) throw new Error("Backup ZIP contains duplicate entry names.");
    totalExpanded += uncompressedSize;
    if (totalExpanded > MAX_ARCHIVE_BYTES) throw new Error("Backup ZIP expanded size exceeds the supported limit.");
    const data = input.slice(dataStart, dataEnd);
    if (crc32(data) !== checksum) throw new Error(`Backup ZIP CRC check failed for ${name}.`);
    files.set(name, data);
    offset = dataEnd;
  }
  const endOffset = input.byteLength - 22;
  if (offset > endOffset || read32(view, endOffset) !== 0x06054b50) throw new Error("Backup ZIP central directory or end record is invalid.");
  const diskNumber = read16(view, endOffset + 4);
  const centralDisk = read16(view, endOffset + 6);
  const entriesOnDisk = read16(view, endOffset + 8);
  const entryCount = read16(view, endOffset + 10);
  const centralSize = read32(view, endOffset + 12);
  const centralOffset = read32(view, endOffset + 16);
  const commentLength = read16(view, endOffset + 20);
  if (diskNumber !== 0 || centralDisk !== 0 || entriesOnDisk !== entryCount || commentLength !== 0) throw new Error("Unsupported multi-disk ZIP or trailing archive comment.");
  if (entryCount > MAX_MEDIA_OBJECTS + 1 || entryCount !== files.size || centralOffset !== offset || centralOffset + centralSize !== endOffset) throw new Error("Backup ZIP directory metadata does not match its entries.");
  let centralCursor = centralOffset;
  const centralNames = new Set<string>();
  for (let index = 0; index < entryCount; index++) {
    if (centralCursor + 46 > endOffset || read32(view, centralCursor) !== 0x02014b50) throw new Error("Backup ZIP central directory entry is invalid.");
    const flags = read16(view, centralCursor + 8);
    const method = read16(view, centralCursor + 10);
    const nameLength = read16(view, centralCursor + 28);
    const extraLength = read16(view, centralCursor + 30);
    const commentLength = read16(view, centralCursor + 32);
    const diskStart = read16(view, centralCursor + 34);
    const end = centralCursor + 46 + nameLength + extraLength + commentLength;
    if (end > endOffset || flags !== 0x0800 || method !== 0 || diskStart !== 0) throw new Error("Backup ZIP central directory entry is invalid.");
    let name: string;
    try { name = decoder.decode(input.subarray(centralCursor + 46, centralCursor + 46 + nameLength)); }
    catch { throw new Error("Backup ZIP central directory contains an invalid name."); }
    if (!files.has(name) || centralNames.has(name)) throw new Error("Backup ZIP central directory does not match local entries.");
    centralNames.add(name);
    centralCursor = end;
  }
  if (centralCursor !== endOffset || centralNames.size !== files.size) throw new Error("Backup ZIP central directory has unexpected data.");
  return files;
}

interface BackupMediaRecord {
  id: string;
  object_key: string;
  filename: string;
  byte_size: number;
  sha256: string;
}

function mediaRecords(manifest: Record<string, unknown>): BackupMediaRecord[] {
  const tables = manifest.tables as Record<string, unknown[]> | undefined;
  if (!tables || typeof tables !== "object" || Array.isArray(tables)) throw new Error("Backup manifest tables are missing.");
  const records: BackupMediaRecord[] = [];
  for (const tableName of ["media_assets", "media_files"]) {
    const rows = tables[tableName] ?? [];
    if (!Array.isArray(rows)) throw new Error(`Backup manifest table ${tableName} is invalid.`);
    for (const value of rows) {
      if (!value || typeof value !== "object") throw new Error("Backup media metadata is invalid.");
      const row = value as Partial<BackupMediaRecord>;
      if (typeof row.id !== "string" || !/^[0-9a-f-]{36}$/i.test(row.id) || typeof row.object_key !== "string" ||
          typeof row.filename !== "string" || !Number.isSafeInteger(row.byte_size) || Number(row.byte_size) < 1 ||
          typeof row.sha256 !== "string" || !/^[a-f0-9]{64}$/i.test(row.sha256)) throw new Error("Backup media metadata is incomplete.");
      records.push(row as BackupMediaRecord);
    }
  }
  if (records.length > MAX_MEDIA_OBJECTS) throw new Error("Backup contains too many media objects.");
  return records;
}

function safeArchiveFilename(filename: string): string {
  const leaf = filename.split(/[\\/]/).pop() ?? "file";
  const normalized = leaf.normalize("NFKC").replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-").replace(/^\\.+/, "").slice(0, 100);
  return normalized || "file";
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
}

export interface SiteBackupValidation {
  siteId: string;
  siteName: string;
  generatedAt: string;
  tableCounts: Record<string, number>;
  mediaCount: number;
  mediaBytes: number;
  archiveBytes: number;
}

export async function validateSiteBackupArchive(input: Uint8Array, expectedSiteId: string): Promise<SiteBackupValidation> {
  if (!expectedSiteId || expectedSiteId.length > 128) throw new Error("Invalid active site identifier.");
  const entries = parseStoredZip(input);
  const manifestBytes = entries.get("manifest.json");
  if (!manifestBytes || manifestBytes.byteLength > MAX_MANIFEST_BYTES) throw new Error("Backup manifest is missing or exceeds the supported size.");
  let manifest: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(decoder.decode(manifestBytes));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("invalid object");
    manifest = parsed as Record<string, unknown>;
  } catch { throw new Error("Backup manifest is not valid UTF-8 JSON."); }
  if (manifest.format !== "nexaos-site-export" || manifest.formatVersion !== 1) throw new Error("Unsupported backup format or version.");
  const site = manifest.site as { id?: unknown; name?: unknown } | undefined;
  if (!site || site.id !== expectedSiteId) throw new Error("Backup belongs to a different site.");
  if (typeof manifest.generatedAt !== "string" || !Number.isFinite(Date.parse(manifest.generatedAt))) throw new Error("Backup timestamp is invalid.");

  const records = mediaRecords(manifest);
  const expectedEntries = new Set(["manifest.json"]);
  const seenIds = new Set<string>();
  const seenKeys = new Set<string>();
  let mediaBytes = 0;
  for (const record of records) {
    if (seenIds.has(record.id) || seenKeys.has(record.object_key)) throw new Error("Backup contains duplicate media identities or storage keys.");
    seenIds.add(record.id);
    seenKeys.add(record.object_key);
    const parts = record.object_key.split("/");
    const isImage = parts.length === 3 && parts[0] === expectedSiteId && parts[1] === record.id;
    const isFile = parts.length === 4 && parts[0] === expectedSiteId && parts[1] === "files" && parts[2] === record.id;
    if ((!isImage && !isFile) || parts.some((part) => !part || part === "." || part === "..")) throw new Error("Backup media key is outside the active site's namespace.");
    if (record.byte_size > 12 * 1024 * 1024) throw new Error("Backup contains a media object larger than the supported limit.");
    mediaBytes += record.byte_size;
    if (mediaBytes > MAX_MEDIA_BYTES) throw new Error("Backup media exceeds the supported total size.");
    const entry = `media/${isImage ? "images" : "files"}/${record.id}/${safeArchiveFilename(record.filename)}`;
    if (expectedEntries.has(entry)) throw new Error("Backup contains duplicate media archive paths.");
    expectedEntries.add(entry);
    const bytes = entries.get(entry);
    if (!bytes || bytes.byteLength !== record.byte_size) throw new Error(`Backup media is missing or has an unexpected size: ${record.id}`);
    const digest = toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", toArrayBuffer(bytes))));
    if (digest !== record.sha256.toLowerCase()) throw new Error(`Backup media checksum mismatch: ${record.id}`);
  }
  if (entries.size !== expectedEntries.size || [...entries.keys()].some((name) => !expectedEntries.has(name))) throw new Error("Backup contains unexpected or unreferenced archive entries.");
  const tables = manifest.tables as Record<string, unknown[]>;
  const tableCounts: Record<string, number> = {};
  for (const [name, rows] of Object.entries(tables)) {
    if (!Array.isArray(rows)) throw new Error(`Backup manifest table ${name} is invalid.`);
    tableCounts[name] = rows.length;
    if (rows.length > 25_000) throw new Error(`Backup manifest table ${name} exceeds the supported row limit.`);
  }
  return {
    siteId: expectedSiteId,
    siteName: typeof site.name === "string" ? site.name : expectedSiteId,
    generatedAt: manifest.generatedAt,
    tableCounts,
    mediaCount: records.length,
    mediaBytes,
    archiveBytes: input.byteLength,
  };
}
