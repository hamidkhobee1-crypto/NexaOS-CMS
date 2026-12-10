import test from "node:test";
import assert from "node:assert/strict";
import { createBlock, safeHref, validatePageDocument, type BuiltinPageBlockType } from "../packages/platform/src/page-builder/schema.ts";
import { parseExtensionBlockSchema } from "../packages/platform/src/extensions/block-schema.ts";

test("page builder validates every supported built-in block", () => {
  const types: BuiltinPageBlockType[] = ["hero", "heading", "paragraph", "button", "columns", "quote", "divider", "spacer", "list", "card", "cta", "testimonial"];
  const blocks = types.map((type) => createBlock(type));
  const document = validatePageDocument({ schemaVersion: 1, blocks });
  assert.equal(document.blocks.length, types.length);
  assert.equal(new Set(document.blocks.map((block) => block.id)).size, types.length);
});

test("unsafe destinations are rejected", () => {
  assert.equal(safeHref("javascript:alert(1)"), null);
  assert.equal(safeHref("//attacker.example/path"), null);
  assert.equal(safeHref("https://user:pass@example.com"), null);
  assert.equal(safeHref("/about"), "/about");
  assert.equal(safeHref("https://example.com/path"), "https://example.com/path");
});

test("extension block schema is constrained and renderable", () => {
  const schema = parseExtensionBlockSchema(JSON.stringify({
    version: 1,
    title: "Promo Block",
    fields: [{ name: "headline", label: "Headline", type: "text", maxLength: 80, defaultValue: "Hello" }],
  }), "vendor-promo", "blocks/promo.json");
  const document = validatePageDocument({ schemaVersion: 1, blocks: [{ id: crypto.randomUUID(), type: schema.type, props: { headline: "Launch" } }] }, [schema]);
  assert.equal(document.blocks[0].props.headline, "Launch");
  assert.throws(() => validatePageDocument({ schemaVersion: 1, blocks: [{ id: crypto.randomUUID(), type: schema.type, props: { headline: "x", onClick: "alert(1)" } }] }, [schema]));
});

test("image blocks require a valid image asset identifier", () => {
  assert.throws(() => createBlock("image"));
  const block = createBlock("image", { assetId: crypto.randomUUID() });
  assert.equal(block.type, "image");
});
