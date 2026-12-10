export async function readBoundedUrlEncodedForm(request: Request, maxBytes: number): Promise<URLSearchParams> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    throw new Error("A positive form size limit is required.");
  }

  const contentType = request.headers.get("Content-Type")?.split(";", 1)[0].trim().toLowerCase();
  if (contentType !== "application/x-www-form-urlencoded") {
    throw new Response("Unsupported form content type.", { status: 415 });
  }

  const declaredLength = request.headers.get("Content-Length");
  if (declaredLength !== null) {
    if (!/^\d+$/.test(declaredLength) || Number(declaredLength) > maxBytes) {
      throw new Response("Payload too large.", { status: 413 });
    }
  }

  if (!request.body) return new URLSearchParams();
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel("Form body exceeded the configured limit.");
        throw new Response("Payload too large.", { status: 413 });
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  let decoded: string;
  try {
    decoded = new TextDecoder("utf-8", { fatal: true }).decode(body);
  } catch {
    throw new Response("Form body must be valid UTF-8.", { status: 400 });
  }
  const params = new URLSearchParams(decoded);
  const seen = new Set<string>();
  let fields = 0;
  for (const [key] of params) {
    fields += 1;
    if (fields > 64 || seen.has(key)) {
      throw new Response("Form contains too many or duplicate fields.", { status: 400 });
    }
    seen.add(key);
  }
  return params;
}


export async function readBoundedFormData(request: Request, maxBytes: number): Promise<FormData> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    throw new Error("A positive multipart size limit is required.");
  }
  const contentType = request.headers.get("Content-Type")?.toLowerCase() ?? "";
  if (!contentType.startsWith("multipart/form-data;")) {
    throw new Response("Multipart form data is required.", { status: 415 });
  }
  const declaredLength = request.headers.get("Content-Length");
  if (declaredLength !== null && (!/^\d+$/.test(declaredLength) || Number(declaredLength) > maxBytes)) {
    throw new Response("Payload too large.", { status: 413 });
  }
  if (!request.body) throw new Response("Empty upload.", { status: 400 });
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel("Multipart body exceeded the configured limit.");
        throw new Response("Payload too large.", { status: 413 });
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const headers = new Headers(request.headers);
  headers.delete("Content-Length");
  const replay = new Request(request.url, { method: "POST", headers, body });
  try {
    return await replay.formData();
  } catch {
    throw new Response("Multipart form is malformed.", { status: 400 });
  }
}
