import test from "node:test";
import assert from "node:assert/strict";
import { TOOL_CATEGORIES, TOOL_REGISTRY, categoryLabel, findTool, isToolSlug } from "../packages/tools/src/registry.ts";
import { enabledTools } from "../packages/tools/src/site-tools.ts";
import { applySecurityHeaders, isToolPagePath, selectContentSecurityPolicy } from "../packages/security/src/headers.ts";
import { MARKETPLACE_CATALOG, findMarketplaceItem } from "../packages/platform/src/marketplace/catalog.ts";

test("tool registry holds 19 unique slugs across five valid categories", () => {
  const slugs = TOOL_REGISTRY.map((tool) => tool.slug);
  assert.equal(slugs.length, 19);
  assert.equal(new Set(slugs).size, slugs.length);
  const validCategories = new Set(TOOL_CATEGORIES.map((category) => category.key));
  assert.ok(TOOL_REGISTRY.every((tool) => validCategories.has(tool.category)));
  assert.ok(TOOL_REGISTRY.every((tool) => tool.name.fa.length > 2 && tool.name.en.length > 2));
  assert.ok(TOOL_REGISTRY.every((tool) => tool.description.fa.length > 10 && tool.description.en.length > 10));
  assert.equal(isToolSlug("merge-pdf"), true);
  assert.equal(isToolSlug("not-a-tool"), false);
  assert.equal(findTool("word-counter")?.category, "text");
});

test("site tools gating defaults to enabled and respects per-site toggles", () => {
  const allOn = enabledTools({ active: true, disabled: new Set() });
  assert.equal(allOn.length, 19);
  const partial = enabledTools({ active: true, disabled: new Set(["split-pdf", "og-preview"]) });
  assert.equal(partial.length, 17);
  assert.ok(!partial.some((tool) => tool.slug === "split-pdf"));
  assert.equal(enabledTools({ active: false, disabled: new Set() }).length, 0);
  assert.equal(categoryLabel("pdf", "fa-IR"), "PDF");
  assert.equal(categoryLabel("calc", "en-US"), "Calculators");
});

test("content security policy stays strict everywhere except public tool pages", () => {
  assert.equal(isToolPagePath("/"), false);
  assert.equal(isToolPagePath("/admin/tools"), false);
  assert.equal(isToolPagePath("/api/tools/usage"), false);
  assert.equal(isToolPagePath("/tools"), true);
  assert.equal(isToolPagePath("/tools/merge-pdf"), true);
  const strict = selectContentSecurityPolicy("/admin");
  assert.ok(strict.includes("script-src 'none'"));
  assert.ok(!strict.includes("unsafe-inline"));
  const toolCsp = selectContentSecurityPolicy("/tools/word-counter");
  assert.ok(toolCsp.includes("script-src 'self' 'unsafe-inline'"));
  assert.ok(toolCsp.includes("img-src 'self' data: blob:"));
  assert.equal(selectContentSecurityPolicy(undefined).includes("script-src 'none'"), true);
});

test("security headers are applied per response with the tools variant only on /tools paths", () => {
  const strictResponse = applySecurityHeaders(new Response(null, { status: 200 }), "/login");
  assert.match(strictResponse.headers.get("Content-Security-Policy") ?? "", /script-src 'none'/);
  const toolResponse = applySecurityHeaders(new Response(null, { status: 200 }), "/tools/merge-pdf");
  const policy = toolResponse.headers.get("Content-Security-Policy") ?? "";
  assert.match(policy, /script-src 'self' 'unsafe-inline'/);
  assert.match(policy, /blob:/);
  assert.equal(toolResponse.headers.get("X-Frame-Options"), "DENY");
});

test("nexa.tools is a first-party marketplace module with the official prefix", () => {
  const item = findMarketplaceItem("nexa.tools");
  assert.ok(item);
  assert.equal(item.packageType, "first-party");
  assert.equal(item.version, "1.2.0");
  assert.ok(item.permissions.length > 0);
  assert.ok(MARKETPLACE_CATALOG.every((entry) => entry.id.startsWith("nexa.")));
});
