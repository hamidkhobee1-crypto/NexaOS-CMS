import test from "node:test";
import assert from "node:assert/strict";
import { createSiteExport } from "../packages/platform/src/backup/site-export";

function fakeDb(rowsFor: (sql: string, args: Array<string | number | null>) => unknown[] = () => []) {
  const calls: Array<{ sql: string; args: Array<string | number | null> }> = [];
  return {
    calls,
    db: {
      async execute(input: { sql: string; args: Array<string | number | null> }) {
        calls.push(input);
        return { rows: input.sql.startsWith("SELECT id, name, slug") ? [{ id: "site-1", name: "Demo" }] : rowsFor(input.sql, input.args) };
      },
    },
  };
}

test("site export scopes table queries to the active site and uses stable export metadata", async () => {
  const mock = fakeDb((sql, args) => sql.includes("FROM content_items") ? [{ id: "content-1", site_id: args[0] }] : []);
  const result = await createSiteExport(mock.db, "site-1", "2026-12-10T00:00:00.000Z");
  assert.equal(result.format, "nexaos-site-export");
  assert.equal(result.formatVersion, 1);
  assert.equal(result.generatedAt, "2026-12-10T00:00:00.000Z");
  assert.equal(result.tables.content_items.length, 1);
  assert.ok(mock.calls.slice(1).every((call) => call.args[0] === "site-1"));
  assert.ok(mock.calls.every((call) => call.sql.includes("LIMIT 25001")));
});

test("site export omits authentication secret tables and user password hashes", async () => {
  const mock = fakeDb();
  const result = await createSiteExport(mock.db, "site-1");
  const serialized = JSON.stringify(result);
  assert.equal(serialized.includes("password_hash"), false);
  assert.equal(serialized.includes("FROM sessions"), false);
  assert.equal(serialized.includes("login_attempts"), false);
  assert.equal(serialized.includes("system_installation"), false);
  assert.ok(result.exclusions.some((entry) => entry.includes("password hashes")));
});

test("site export rejects missing site records", async () => {
  const mock = fakeDb();
  mock.db.execute = async () => ({ rows: [] });
  await assert.rejects(() => createSiteExport(mock.db, "not-found"), /Site not found/);
});

test("site export rejects oversized table results", async () => {
  const mock = fakeDb((sql) => sql.includes("FROM content_items") ? Array.from({ length: 25_001 }, (_, i) => ({ id: String(i) })) : []);
  await assert.rejects(() => createSiteExport(mock.db, "site-1"), /row limit exceeded/);
});
