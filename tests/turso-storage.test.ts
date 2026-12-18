import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// The deployment is Turso-only: media bytes live in the database (migration 0006)
// and no R2 bucket, binding or CLI provisioning step may come back.
test("deployment has no R2 dependency anywhere", async () => {
  const wrangler = await readFile("apps/web/wrangler.jsonc", "utf8");
  assert.doesNotMatch(wrangler, /r2_buckets|"MEDIA_BUCKET"|nexaos-media/);
  const wranglerDeploy = await readFile("apps/web/wrangler.deploy.jsonc", "utf8");
  assert.doesNotMatch(wranglerDeploy, /r2_buckets|"MEDIA_BUCKET"|nexaos-media/);

  const deployWorkflow = await readFile(".github/workflows/deploy.yml", "utf8");
  assert.doesNotMatch(deployWorkflow, /r2 bucket|R2 media|nexaos-media/i);

  const env = await readFile("packages/core/src/env.ts", "utf8");
  assert.ok(!env.includes("MEDIA_BUCKET"), "RuntimeEnv must not reference MEDIA_BUCKET");

  for (const route of ["apps/web/app/routes/admin-media.tsx", "apps/web/app/routes/admin-backup.tsx", "apps/web/app/routes/media-file.ts", "apps/web/app/routes/file-download.ts"]) {
    const source = await readFile(route, "utf8");
    assert.ok(!source.includes("MEDIA_BUCKET"), `${route} must not reference MEDIA_BUCKET`);
    assert.ok(!/env\.MEDIA|MEDIA_BUCKET/.test(source), `${route} must not use the R2 binding`);
  }

  const cli = await readFile("tools/cli/src/index.ts", "utf8");
  assert.ok(!cli.includes("ensureR2Bucket"), "CLI must not provision R2 buckets");
});

test("media object storage migration and helper exist", async () => {
  const migration = await readFile("packages/database/migrations/0006_media_object_bytes.sql", "utf8");
  assert.match(migration, /CREATE TABLE IF NOT EXISTS media_object_bytes/);
  assert.match(migration, /CHECK \(length\(data\) > 0\)/);
  const store = await readFile("packages/platform/src/media/object-store.ts", "utf8");
  assert.match(store, /media_object_bytes/);
  assert.match(store, /export function mediaObjectUpsertStatement/);
  assert.match(store, /export async function getMediaObject/);
});
