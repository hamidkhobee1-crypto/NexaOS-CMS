import test from "node:test";
import assert from "node:assert/strict";
import { detectDocumentMime, detectImageMime, MAX_DOCUMENT_BYTES, MAX_IMAGE_BYTES, safeUploadFilename } from "../packages/platform/src/media/validation.ts";

test("image content detection requires actual JPEG, PNG, GIF and WebP signatures", () => {
  assert.equal(detectImageMime(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "image/png");
  assert.equal(detectImageMime(new Uint8Array([0xff, 0xd8, 0xff, 0x00])), "image/jpeg");
  assert.equal(detectImageMime(new TextEncoder().encode("GIF89a")), "image/gif");
  assert.equal(detectImageMime(new TextEncoder().encode("RIFF0000WEBP")), "image/webp");
  assert.equal(detectImageMime(new TextEncoder().encode("<svg xmlns=\"http://www.w3.org/2000/svg\"/>")), null);
  assert.equal(detectImageMime(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0])), null);
});

test("document detection binds MIME, extension and safe content", () => {
  assert.equal(detectDocumentMime(new TextEncoder().encode("%PDF-1.7"), "application/pdf", "manual.pdf"), "application/pdf");
  assert.equal(detectDocumentMime(new TextEncoder().encode("hello"), "text/plain", "notes.txt"), "text/plain");
  assert.equal(detectDocumentMime(new TextEncoder().encode("a,b\n1,2"), "text/csv", "data.csv"), "text/csv");
  assert.equal(detectDocumentMime(new TextEncoder().encode("<svg/>"), "text/plain", "notes.txt"), "text/plain");
  assert.equal(detectDocumentMime(new Uint8Array([0x00, 0x01]), "text/plain", "notes.txt"), null);
  assert.equal(detectDocumentMime(new TextEncoder().encode("hello"), "text/plain", "notes.csv"), null);
  assert.equal(detectDocumentMime(new TextEncoder().encode("hello"), "text/html", "notes.html"), null);
});

test("filenames are reduced to safe basenames and upload limits are explicit", () => {
  assert.equal(safeUploadFilename("../../my report.pdf", "file"), "my-report.pdf");
  assert.equal(safeUploadFilename("...", "file"), "file");
  assert.equal(MAX_IMAGE_BYTES, 8 * 1024 * 1024);
  assert.equal(MAX_DOCUMENT_BYTES, 12 * 1024 * 1024);
});
