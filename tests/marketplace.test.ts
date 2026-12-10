import test from "node:test";
import assert from "node:assert/strict";
import { MARKETPLACE_CATALOG, findMarketplaceItem } from "../packages/platform/src/marketplace/catalog.ts";
import { THEME_CATALOG, findTheme, normalizeThemeId } from "../packages/platform/src/themes/catalog.ts";
import { parseExtensionBlockSchema } from "../packages/platform/src/extensions/block-schema.ts";
import { readFile } from "node:fs/promises";

 test("built-in marketplace catalog has unique official modules with valid metadata", () => {
  const ids = MARKETPLACE_CATALOG.map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(MARKETPLACE_CATALOG.length >= 4);
  assert.ok(MARKETPLACE_CATALOG.every((item) => item.id.startsWith("nexa.") && item.version === "1.2.0" && item.permissions.length > 0));
  assert.equal(findMarketplaceItem("nexa.commerce")?.capabilities.includes("orders"), true);
  assert.equal(findMarketplaceItem("unknown-module"), null);
});

test("theme catalog permits only registered themes and includes one default", () => {
  assert.equal(new Set(THEME_CATALOG.map((theme) => theme.id)).size, THEME_CATALOG.length);
  assert.equal(findTheme("nexa-default")?.id, "nexa-default");
  assert.equal(normalizeThemeId("not-a-theme"), "nexa-default");
});

test("example extension manifest and block schema satisfy the declarative contract", async () => {
  const manifest = JSON.parse(await readFile("extensions/examples/sample-notice/manifest.json", "utf8")) as Record<string, unknown>;
  assert.equal(manifest.type, "declarative");
  assert.deepEqual(manifest.permissions, ["blocks.register"]);
  assert.deepEqual(manifest.capabilities, ["blocks"]);
  const schemaJson = await readFile("extensions/examples/sample-notice/blocks/notice.json", "utf8");
  const schema = parseExtensionBlockSchema(schemaJson, "sample-notice", "blocks/notice.json");
  assert.equal(schema.type, "ext:sample-notice:notice");
  assert.equal(schema.fields.length, 3);
});

test("extension block parser rejects unsafe identifiers, file paths and duplicate fields", () => {
  const valid = JSON.stringify({ version: 1, title: "Notice", fields: [{ name: "body", label: "Body", type: "text", maxLength: 100, defaultValue: "" }] });
  assert.throws(() => parseExtensionBlockSchema(valid, "nexa-owned", "blocks/notice.json"));
  assert.throws(() => parseExtensionBlockSchema(valid, "sample-notice", "../notice.json"));
  const duplicate = JSON.stringify({ version: 1, title: "Notice", fields: [
    { name: "body", label: "Body", type: "text", maxLength: 100, defaultValue: "" },
    { name: "body", label: "Body 2", type: "text", maxLength: 100, defaultValue: "" },
  ] });
  assert.throws(() => parseExtensionBlockSchema(duplicate, "sample-notice", "blocks/notice.json"));
});
