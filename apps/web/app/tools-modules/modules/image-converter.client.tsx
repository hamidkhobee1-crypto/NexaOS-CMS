// Batch image conversion — ported from the FreeKit image converter.
import { useState } from "react";
import type { ToolProps } from "../kit.client";
import { DownloadButton, ErrorNote, FileDrop, formatBytes } from "../kit.client";

const T = {
  fa: { drop: "تصاویر را انتخاب یا اینجا رها کنید (چندتایی)", targetFormat: "فرمت خروجی", process: "تبدیل", processing: "در حال پردازش…", clear: "پاک‌کردن", error: "پردازش فایل‌ها ناموفق بود.", download: "دانلود" },
  en: { drop: "Choose or drop images (multiple)", targetFormat: "Output format", process: "Convert", processing: "Processing…", clear: "Clear", error: "Could not process the files.", download: "Download" },
} as const;

type Item = { name: string; blob: Blob; fromSize: number };

export default function ImageConverter({ locale }: ToolProps) {
  const S = locale === "en-US" ? T.en : T.fa;
  const [files, setFiles] = useState<File[]>([]);
  const [format, setFormat] = useState<"image/png" | "image/jpeg" | "image/webp">("image/webp");
  const [results, setResults] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function process() {
    if (files.length === 0) return;
    setBusy(true);
    setErr("");
    const out: Item[] = [];
    try {
      for (const f of files) {
        const img = await createImageBitmap(f);
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0);
        // jpeg has no alpha: fill white background first
        if (format === "image/jpeg") {
          ctx.globalCompositeOperation = "destination-over";
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, format));
        if (!blob) throw new Error("encode failed");
        const ext = format.split("/")[1].replace("jpeg", "jpg");
        out.push({ name: `${f.name.replace(/\.[^.]+$/, "")}.${ext}`, blob, fromSize: f.size });
      }
      setResults(out);
    } catch {
      setErr(S.error);
    }
    setBusy(false);
  }

  return (
    <div className="tool-stack">
      <FileDrop accept="image/*" multiple onFiles={setFiles} label={S.drop} />
      {files.length > 0 ? (
        <div className="tool-inline-row">
          <label className="tool-field tool-field-wide">
            <span className="tool-field-label">{S.targetFormat}</span>
            <select className="tool-input" value={format} onChange={(event) => setFormat(event.target.value as typeof format)}>
              <option value="image/webp">WebP</option>
              <option value="image/png">PNG</option>
              <option value="image/jpeg">JPEG</option>
            </select>
          </label>
          <button type="button" className="button button-primary" onClick={process} disabled={busy}>
            {busy ? S.processing : `${S.process} (${files.length})`}
          </button>
          <button type="button" className="button button-secondary" onClick={() => { setFiles([]); setResults([]); }}>{S.clear}</button>
        </div>
      ) : null}
      {err ? <ErrorNote message={err} /> : null}
      {results.length > 0 ? (
        <ul className="tool-list">
          {results.map((r, i) => (
            <li className="tool-row" key={r.name + i}>
              <div className="tool-row-info">
                <p className="tool-row-title">{r.name}</p>
                <p className="muted">{formatBytes(r.fromSize)} → {formatBytes(r.blob.size)}</p>
              </div>
              <DownloadButton blob={r.blob} filename={r.name} label={S.download} />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
