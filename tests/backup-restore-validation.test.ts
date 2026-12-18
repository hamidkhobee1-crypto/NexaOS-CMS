import test from "node:test";
import assert from "node:assert/strict";
import { createSiteBackupArchive } from "../packages/platform/src/backup/archive.ts";
import { validateSiteBackupArchive } from "../packages/platform/src/backup/restore-validation.ts";

const SITE_ID = "123e4567-e89b-42d3-a456-426614174000";

function exportFixture() {
  return {
    format: "nexaos-site-export",
    formatVersion: 1,
    generatedAt: "2026-12-10T20:00:00.000Z",
    site: { id: SITE_ID, name: "Test Site" },
    tables: { content_items: [], media_assets: [], media_files: [] },
    exclusions: ["Media object bytes are not included in the metadata-only export."],
  };
}

async function createArchive() {
  return createSiteBackupArchive(exportFixture(), { get: async () => null }, SITE_ID);
}

test("creates a ZIP archive and validates its site-bound manifest", async () => {
  const archive = await createArchive();
  const result = await validateSiteBackupArchive(archive.bytes, SITE_ID);
  assert.equal(result.siteId, SITE_ID);
  assert.equal(result.siteName, "Test Site");
  assert.equal(result.mediaCount, 0);
  assert.equal(result.tableCounts.content_items, 0);
});

test("rejects a backup belonging to another site", async () => {
  const archive = await createArchive();
  await assert.rejects(
    validateSiteBackupArchive(archive.bytes, "123e4567-e89b-42d3-a456-426614174001"),
    /different site/,
  );
});

test("rejects unsupported site export versions before packaging", async () => {
  const invalid = { ...exportFixture(), formatVersion: 2 };
  await assert.rejects(
    createSiteBackupArchive(invalid, { get: async () => null }, SITE_ID),
    /Unsupported site export format or version/,
  );
});

test("rejects altered manifest bytes using CRC validation", async () => {
  const archive = await createArchive();
  const corrupted = archive.bytes.slice();
  corrupted[43] ^= 0x01;
  await assert.rejects(validateSiteBackupArchive(corrupted, SITE_ID), /CRC check failed/);
});

test("rejects unsupported ZIP compression methods", async () => {
  const archive = await createArchive();
  const unsupported = archive.bytes.slice();
  unsupported[8] = 8;
  await assert.rejects(validateSiteBackupArchive(unsupported, SITE_ID), /Unsupported ZIP flags or compression method/);
});
