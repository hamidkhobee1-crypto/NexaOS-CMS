import { unzipSync } from "fflate";
import { parseExtensionBlockSchema } from "./block-schema";

const MAX_ARCHIVE_BYTES = 2 * 1024 * 1024;
const MAX_TOTAL_UNCOMPRESSED = 4 * 1024 * 1024;
const MAX_FILE_BYTES = 512 * 1024;
const MAX_FILES = 50;
const MAX_COMPRESSION_RATIO = 100;

export interface DeclarativeExtensionManifest {
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  type: "declarative";
  coreCompatibility: string;
  permissions: string[];
  capabilities: string[];
}

export interface ValidatedExtensionPackage {
  manifest: DeclarativeExtensionManifest;
  digest: string;
  files: Array<{ path: string; type: "block-schema" | "template" | "translation" | "style-token"; contentJson: string }>;
}

interface CentralEntry {
  path: string;
  compressedSize: number;
  uncompressedSize: number;
  localHeaderOffset: number;
  method: number;
  isDirectory: boolean;
}

function fail(message: string): never {
  throw new Error(message);
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function isSafePath(path: string): boolean {
  if (!path || path.length > 180 || path.startsWith("/") || path.includes("\\") || path.includes("\0") || path.includes(":")) return false;
  const parts = path.split("/");
  if (parts.some((part) => !part || part === "." || part === ".." || part.startsWith("."))) return false;
  return path === "manifest.json" || path === "signature.json" ||
    /^blocks\/[a-z][a-z0-9-]{0,47}\.json$/.test(path);
}

function inspectCentralDirectory(bytes: Uint8Array): CentralEntry[] {
  if (bytes.byteLength < 22 || bytes.byteLength > MAX_ARCHIVE_BYTES) fail("ZIP size is outside the permitted range.");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const minimum = Math.max(0, bytes.byteLength - 65_557);
  let eocd = -1;
  for (let offset = bytes.byteLength - 22; offset >= minimum; offset -= 1) {
    if (view.getUint32(offset, true) === 0x06054b50) {
      const commentLength = view.getUint16(offset + 20, true);
      if (offset + 22 + commentLength === bytes.byteLength) { eocd = offset; break; }
    }
  }
  if (eocd < 0) fail("ZIP end-of-directory record is missing or malformed.");
  const disk = view.getUint16(eocd + 4, true);
  const centralDisk = view.getUint16(eocd + 6, true);
  const diskEntries = view.getUint16(eocd + 8, true);
  const totalEntries = view.getUint16(eocd + 10, true);
  const centralSize = view.getUint32(eocd + 12, true);
  const centralOffset = view.getUint32(eocd + 16, true);
  if (disk !== 0 || centralDisk !== 0 || diskEntries !== totalEntries) fail("Multi-disk ZIP archives are not supported.");
  if (totalEntries === 0xffff || centralSize === 0xffffffff || centralOffset === 0xffffffff) fail("ZIP64 packages are not supported.");
  if (totalEntries < 2 || totalEntries > MAX_FILES || centralOffset + centralSize > eocd) fail("ZIP file count or central directory bounds are invalid.");

  const entries: CentralEntry[] = [];
  const names = new Set<string>();
  const localOffsets = new Set<number>();
  const dataRanges: Array<{ start: number; end: number }> = [];
  let cursor = centralOffset;
  let totalUncompressed = 0;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  for (let index = 0; index < totalEntries; index += 1) {
    if (cursor + 46 > centralOffset + centralSize || view.getUint32(cursor, true) !== 0x02014b50) fail("ZIP central directory entry is malformed.");
    const flags = view.getUint16(cursor + 8, true);
    const method = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const uncompressedSize = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const diskStart = view.getUint16(cursor + 34, true);
    const externalAttributes = view.getUint32(cursor + 38, true);
    const localHeaderOffset = view.getUint32(cursor + 42, true);
    const recordEnd = cursor + 46 + nameLength + extraLength + commentLength;
    if (recordEnd > centralOffset + centralSize || diskStart !== 0 || localHeaderOffset >= centralOffset || localOffsets.has(localHeaderOffset)) fail("ZIP entry bounds are invalid.");
    if ((flags & 0x1) !== 0 || (flags & 0x40) !== 0 || ![0, 8].includes(method)) fail("Encrypted or unsupported ZIP compression is not allowed.");
    if (localHeaderOffset + 30 > centralOffset || view.getUint32(localHeaderOffset, true) !== 0x04034b50) fail("ZIP local header is invalid.");
    const name = decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLength));
    const localFlags = view.getUint16(localHeaderOffset + 6, true);
    const localMethod = view.getUint16(localHeaderOffset + 8, true);
    const localNameLength = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLength = view.getUint16(localHeaderOffset + 28, true);
    const localNameStart = localHeaderOffset + 30;
    const localDataStart = localNameStart + localNameLength + localExtraLength;
    if (localFlags !== flags || localMethod !== method || localNameStart + localNameLength > centralOffset) fail("ZIP local and central headers disagree.");
    const localName = decoder.decode(bytes.subarray(localNameStart, localNameStart + localNameLength));
    if (localName !== name) fail("ZIP local and central paths disagree.");
    const dataEnd = localDataStart + compressedSize;
    if (localDataStart > centralOffset || dataEnd > centralOffset) fail("ZIP file data overlaps the central directory.");
    localOffsets.add(localHeaderOffset);
    if (compressedSize > 0) dataRanges.push({ start: localHeaderOffset, end: dataEnd });
    const isDirectory = name.endsWith("/");
    const unixMode = externalAttributes >>> 16;
    if ((unixMode & 0xf000) === 0xa000) fail("Symbolic links are not allowed in extension packages.");
    if (!isDirectory) {
      if (!isSafePath(name) || names.has(name)) fail("The package contains an unsafe or duplicate path.");
      if (uncompressedSize > MAX_FILE_BYTES) fail("A package file exceeds the decompressed size limit.");
      if (uncompressedSize > 0 && (compressedSize === 0 || uncompressedSize / compressedSize > MAX_COMPRESSION_RATIO)) fail("The package compression ratio is too high.");
      totalUncompressed += uncompressedSize;
      if (totalUncompressed > MAX_TOTAL_UNCOMPRESSED) fail("The package exceeds the total decompressed size limit.");
      names.add(name);
    }
    entries.push({ path: name, compressedSize, uncompressedSize, localHeaderOffset, method, isDirectory });
    cursor = recordEnd;
  }
  if (cursor !== centralOffset + centralSize) fail("ZIP central directory has trailing or inconsistent data.");
  dataRanges.sort((a, b) => a.start - b.start);
  for (let index = 1; index < dataRanges.length; index += 1) {
    if (dataRanges[index].start < dataRanges[index - 1].end) fail("ZIP entries overlap in the local data region.");
  }
  return entries.filter((entry) => !entry.isDirectory);
}

async function sha256Hex(data: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", toArrayBuffer(data));
  return [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, "0")).join("");
}

function base64Bytes(value: string): Uint8Array {
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(value) || value.length > 256) fail("Signature encoding is invalid.");
  const binary = atob(value);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function parseJson(bytes: Uint8Array, label: string): unknown {
  try { return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)); }
  catch { return fail(`${label} must contain valid UTF-8 JSON.`); }
}

function validateManifest(value: unknown): DeclarativeExtensionManifest {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail("Extension manifest is invalid.");
  const manifest = value as Record<string, unknown>;
  const stringField = (name: string, max: number) => typeof manifest[name] === "string" && (manifest[name] as string).length > 0 && (manifest[name] as string).length <= max;
  if (!stringField("id", 64) || !/^[a-z][a-z0-9-]{2,63}$/.test(String(manifest.id))) fail("Extension identifier is invalid.");
  if (String(manifest.id).startsWith("nexa-")) fail("The reserved vendor namespace cannot be installed from uploaded packages.");
  if (!stringField("name", 80) || !stringField("version", 32) || !/^\d+\.\d+\.\d+(?:-[0-9a-z.-]+)?$/.test(String(manifest.version))) fail("Extension name or version is invalid.");
  if (!stringField("description", 240) || !stringField("author", 80)) fail("Extension metadata is incomplete.");
  if (manifest.type !== "declarative" || manifest.coreCompatibility !== ">=1.0.0 <2.0.0") fail("Only NexaOS 1.x declarative extensions are supported.");
  if (!Array.isArray(manifest.permissions) || manifest.permissions.length !== 1 || manifest.permissions[0] !== "blocks.register") fail("Only the blocks.register capability is supported in this release.");
  if (!Array.isArray(manifest.capabilities) || manifest.capabilities.length !== 1 || manifest.capabilities[0] !== "blocks") fail("Only declarative block extensions are supported in this release.");
  return manifest as unknown as DeclarativeExtensionManifest;
}

export async function validateSignedExtensionZip(zipBytes: Uint8Array, trustedPublicKeyBase64: string, trustedKeyId: string): Promise<ValidatedExtensionPackage> {
  if (!trustedPublicKeyBase64 || !/^[a-f0-9]{16,64}$/.test(trustedKeyId)) fail("Extension package verification is not configured.");
  const entries = inspectCentralDirectory(zipBytes);
  const byPath = new Map(entries.map((entry) => [entry.path, entry]));
  if (!byPath.has("manifest.json") || !byPath.has("signature.json")) fail("Package must include manifest.json and signature.json.");
  let extracted: Record<string, Uint8Array>;
  try { extracted = unzipSync(zipBytes); }
  catch { return fail("ZIP archive could not be safely decompressed."); }
  const names = Object.keys(extracted).filter((name) => extracted[name] instanceof Uint8Array);
  if (names.length !== entries.length) fail("ZIP entries differ from the validated directory.");
  let actualTotal = 0;
  for (const entry of entries) {
    const data = extracted[entry.path];
    if (!data || data.byteLength !== entry.uncompressedSize) fail("ZIP entry size does not match its directory record.");
    actualTotal += data.byteLength;
    if (actualTotal > MAX_TOTAL_UNCOMPRESSED) fail("Package decompression limit exceeded.");
  }
  const manifest = validateManifest(parseJson(extracted["manifest.json"], "manifest.json"));
  const signature = parseJson(extracted["signature.json"], "signature.json") as Record<string, unknown>;
  if (signature.algorithm !== "Ed25519" || typeof signature.digestSha256 !== "string" || typeof signature.signatureBase64 !== "string" || signature.keyId !== trustedKeyId) fail("Signature manifest or signing key identity is invalid.");
  const signedFiles = entries.filter((entry) => entry.path !== "signature.json").map((entry) => entry.path).sort();
  if (signedFiles.length < 2 || signedFiles.some((path) => path !== "manifest.json" && !path.startsWith("blocks/"))) fail("A declarative package must contain a manifest and at least one block schema only.");
  const digestParts: string[] = [];
  for (const path of signedFiles) digestParts.push(`${path}\0${await sha256Hex(extracted[path])}\n`);
  const digest = await sha256Hex(new TextEncoder().encode(digestParts.join("")));
  if (digest !== signature.digestSha256) fail("Package digest does not match its signature manifest.");
  const keyBytes = base64Bytes(trustedPublicKeyBase64);
  const signatureBytes = base64Bytes(signature.signatureBase64);
  if (keyBytes.byteLength !== 32 || signatureBytes.byteLength !== 64) fail("Ed25519 key or signature length is invalid.");
  try {
    const publicKey = await crypto.subtle.importKey("raw", toArrayBuffer(keyBytes), { name: "Ed25519" }, false, ["verify"]);
    const digestBytes = Uint8Array.from(digest.match(/.{2}/g)!.map((part) => parseInt(part, 16)));
    const valid = await crypto.subtle.verify({ name: "Ed25519" }, publicKey, toArrayBuffer(signatureBytes), toArrayBuffer(digestBytes));
    if (!valid) fail("Package signature verification failed.");
  } catch (error) {
    if (error instanceof Error && error.message.includes("signature")) throw error;
    fail("Ed25519 signature verification is unavailable or invalid.");
  }
  const files: ValidatedExtensionPackage["files"] = [];
  for (const path of signedFiles) {
    if (path === "manifest.json") continue;
    const contentJson = new TextDecoder("utf-8", { fatal: true }).decode(extracted[path]);
    const parsed = JSON.parse(contentJson) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) fail(`Extension file ${path} must contain a JSON object.`);
    const type = "block-schema" as const;
    parseExtensionBlockSchema(JSON.stringify(parsed), manifest.id, path);
    files.push({ path, type, contentJson: JSON.stringify(parsed) });
  }
  return { manifest, digest, files };
}
