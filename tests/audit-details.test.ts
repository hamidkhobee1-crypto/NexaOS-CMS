import test from "node:test";
import assert from "node:assert/strict";
import { formatAuditDetails } from "../packages/platform/src/audit/details";

test("audit details format valid JSON as readable text", () => {
  assert.equal(formatAuditDetails('{"status":"ok","count":2}'), '{\n  "status": "ok",\n  "count": 2\n}');
});

test("audit details gracefully handle malformed JSON", () => {
  assert.equal(formatAuditDetails("{invalid"), "جزئیات ثبت‌شده قابل خواندن نیست.");
});

test("audit details preserve script-like payload as text", () => {
  const payload = '{"html":"<script>alert(1)</script>"}';
  assert.match(formatAuditDetails(payload), /<script>alert\(1\)<\/script>/);
});
