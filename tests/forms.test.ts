import test from "node:test";
import assert from "node:assert/strict";
import { readBoundedUrlEncodedForm } from "../packages/security/src/forms.ts";

function formRequest(body: string, headers: Record<string, string> = {}): Request {
  return new Request("https://example.test/action", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", ...headers },
    body,
  });
}

test("bounded form parser reads URL-encoded fields", async () => {
  const form = await readBoundedUrlEncodedForm(formRequest("name=NexaOS&locale=fa-IR"), 128);
  assert.equal(form.get("name"), "NexaOS");
  assert.equal(form.get("locale"), "fa-IR");
});

test("bounded form parser rejects oversized streamed bodies without Content-Length", async () => {
  await assert.rejects(
    () => readBoundedUrlEncodedForm(formRequest("name=" + "x".repeat(128)), 32),
    (error: unknown) => error instanceof Response && error.status === 413,
  );
});

test("bounded form parser rejects oversized declared lengths", async () => {
  await assert.rejects(
    () => readBoundedUrlEncodedForm(formRequest("name=x", { "Content-Length": "4096" }), 32),
    (error: unknown) => error instanceof Response && error.status === 413,
  );
});

test("bounded form parser rejects multipart and unsupported content types", async () => {
  const request = new Request("https://example.test/action", {
    method: "POST",
    headers: { "Content-Type": "multipart/form-data; boundary=example" },
    body: "--example--",
  });
  await assert.rejects(
    () => readBoundedUrlEncodedForm(request, 128),
    (error: unknown) => error instanceof Response && error.status === 415,
  );
});


test("bounded form parser rejects duplicate and excessive field names", async () => {
  await assert.rejects(
    () => readBoundedUrlEncodedForm(formRequest("name=first&name=second"), 128),
    (error: unknown) => error instanceof Response && error.status === 400,
  );
  const manyFields = Array.from({ length: 65 }, (_, index) => `f${index}=x`).join("&");
  await assert.rejects(
    () => readBoundedUrlEncodedForm(formRequest(manyFields), 2_048),
    (error: unknown) => error instanceof Response && error.status === 400,
  );
});
