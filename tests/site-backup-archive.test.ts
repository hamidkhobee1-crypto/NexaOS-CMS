import test from "node:test";
import assert from "node:assert/strict";
import { createSiteBackupArchive } from "../packages/platform/src/backup/archive";

const fileBytes = new TextEncoder().encode("verified-media-content");
function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}
async function digest(bytes: Uint8Array): Promise<string> {
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", toArrayBuffer(bytes))), (value) => value.toString(16).padStart(2, "0")).join("");
}
interface ExportFixture {
  format: string;
  formatVersion: number;
  generatedAt: string;
  site: { id: string };
  tables: Record<string, unknown[]>;
  exclusions: string[];
}
function exportFixture(overrides: Partial<ExportFixture> = {}): ExportFixture {
  return {
    format: "nexaos-site-export",
    formatVersion: 1,
    generatedAt: "2026-12-11T00:00:00.000Z",
    site: { id: "site-1" },
    tables: {
      media_assets: [{ id: "11111111-1111-4111-8111-111111111111", object_key: "site-1/11111111-1111-4111-8111-111111111111/photo.png", filename: "photo.png", mime_type: "image/png", byte_size: fileBytes.length, sha256: "" }],
      media_files: [],
    },
    exclusions: ["Media object bytes are not included in the metadata-only export; media metadata and object keys are included."],
    ...overrides,
  };
}

function bucketFor(bytes: Uint8Array, actualSize = bytes.length) {
  const requested: string[] = [];
  return {
    requested,
    bucket: {
      async get(key: string) {
        requested.push(key);
        return { size: actualSize, body: new ReadableStream<Uint8Array>({ start(controller) { controller.enqueue(bytes); controller.close(); } }) };
      },
    },
  };
}

test("backup ZIP contains manifest and verified media bytes", async () => {
  const fixture = exportFixture();
  (fixture.tables.media_assets[0] as { sha256: string }).sha256 = await digest(fileBytes);
  const storage = bucketFor(fileBytes);
  const result = await createSiteBackupArchive(fixture, storage.bucket, "site-1");
  assert.equal(result.mediaCount, 1);
  assert.equal(result.mediaBytes, fileBytes.length);
  assert.equal(new DataView(result.bytes.buffer, result.bytes.byteOffset).getUint32(0, true), 0x04034b50);
  const archiveText = new TextDecoder().decode(result.bytes);
  assert.ok(archiveText.includes("media/images/11111111-1111-4111-8111-111111111111/photo.png"));
  assert.ok(archiveText.includes('"objectCount": 1'));
  assert.ok(!archiveText.includes("Media object bytes are not included"));
  assert.deepEqual(storage.requested, ["site-1/11111111-1111-4111-8111-111111111111/photo.png"]);
});

test("backup rejects media objects outside the active site's storage namespace", async () => {
  const fixture = exportFixture();
  (fixture.tables.media_assets[0] as { object_key: string }).object_key = "other-site/private.bin";
  (fixture.tables.media_assets[0] as { sha256: string }).sha256 = await digest(fileBytes);
  const storage = bucketFor(fileBytes);
  await assert.rejects(() => createSiteBackupArchive(fixture, storage.bucket, "site-1"), /outside the active site's storage namespace/);
  assert.equal(storage.requested.length, 0);
});

test("backup rejects missing or size-mismatched media objects", async () => {
  const fixture = exportFixture();
  (fixture.tables.media_assets[0] as { sha256: string }).sha256 = await digest(fileBytes);
  const storage = bucketFor(fileBytes, fileBytes.length + 1);
  await assert.rejects(() => createSiteBackupArchive(fixture, storage.bucket, "site-1"), /missing or has an unexpected size/);
});

test("backup rejects media checksum mismatches", async () => {
  const fixture = exportFixture();
  (fixture.tables.media_assets[0] as { sha256: string }).sha256 = "0".repeat(64);
  const storage = bucketFor(fileBytes);
  await assert.rejects(() => createSiteBackupArchive(fixture, storage.bucket, "site-1"), /checksum mismatch/);
});

test("backup rejects incomplete media metadata", async () => {
  const fixture = exportFixture();
  (fixture.tables.media_assets[0] as { sha256: string }).sha256 = "invalid";
  const storage = bucketFor(fileBytes);
  await assert.rejects(() => createSiteBackupArchive(fixture, storage.bucket, "site-1"), /metadata is incomplete/);
});

test("backup rejects an export belonging to a different site", async () => {
  const fixture = exportFixture({ site: { id: "other-site" } });
  const storage = bucketFor(fileBytes);
  await assert.rejects(() => createSiteBackupArchive(fixture, storage.bucket, "site-1"), /identity does not match/);
  assert.equal(storage.requested.length, 0);
});

test("backup rejects duplicate media identifiers across metadata tables", async () => {
  const fixture = exportFixture();
  (fixture.tables.media_assets[0] as { sha256: string }).sha256 = await digest(fileBytes);
  fixture.tables.media_files = [{ ...(fixture.tables.media_assets[0] as object) }];
  const storage = bucketFor(fileBytes);
  await assert.rejects(() => createSiteBackupArchive(fixture, storage.bucket, "site-1"), /Duplicate media identity/);
  assert.equal(storage.requested.length, 0);
});

test("backup rejects unsupported export formats before reading media bytes", async () => {
  const fixture = exportFixture({ formatVersion: 99 });
  const storage = bucketFor(fileBytes);
  await assert.rejects(() => createSiteBackupArchive(fixture, storage.bucket, "site-1"), /Unsupported site export format/);
  assert.equal(storage.requested.length, 0);
});

test("backup rejects oversized manifests", async () => {
  const fixture = exportFixture({ tables: { media_assets: [], media_files: [], content_items: [{ body: "x".repeat(16 * 1024 * 1024) }] } });
  await assert.rejects(() => createSiteBackupArchive(fixture, bucketFor(fileBytes).bucket, "site-1"), /manifest exceeds the supported size/);
});
