// Images to PDF — ported from the FreeKit images-to-pdf tool (pdf-lib is lazy-loaded).
import { useState } from "react";
import type { ToolProps } from "../kit.client";
import { DownloadButton, ErrorNote, FileDrop } from "../kit.client";

const T = {
  fa: { drop: "تصاویر PNG یا JPEG را انتخاب یا اینجا رها کنید", process: "ساخت PDF", processing: "در حال پردازش…", clear: "پاک‌کردن", error: "پردازش فایل‌ها ناموفق بود.", invalidFile: "فایل تصویر معتبر نیست.", download: "دانلود", moveUp: "بالا", moveDown: "پایین", remove: "حذف" },
  en: { drop: "Choose or drop PNG/JPEG images", process: "Build PDF", processing: "Processing…", clear: "Clear", error: "Could not process the files.", invalidFile: "Invalid image file.", download: "Download", moveUp: "Move up", moveDown: "Move down", remove: "Remove" },
} as const;

export default function ImagesToPdf({ locale }: ToolProps) {
  const S = locale === "en-US" ? T.en : T.fa;
  const [files, setFiles] = useState<File[]>([]);
  const [result, setResult] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  function addFiles(list: File[]) {
    const imgs = list.filter((f) => f.type === "image/png" || f.type === "image/jpeg");
    if (imgs.length === 0) {
      setErr(S.invalidFile);
      return;
    }
    setErr("");
    setFiles((prev) => [...prev, ...imgs]);
    setResult(null);
  }

  function move(i: number, dir: -1 | 1) {
    setFiles((prev) => {
      const next = [...prev];
      const j = i + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  async function build() {
    if (files.length === 0) return;
    setBusy(true);
    setErr("");
    try {
      const { PDFDocument } = await import("pdf-lib");
      const out = await PDFDocument.create();
      for (const f of files) {
        const bytes = await f.arrayBuffer();
        const img = f.type === "image/png" ? await out.embedPng(bytes) : await out.embedJpg(bytes);
        const page = out.addPage([img.width, img.height]);
        page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
      }
      const bytes = await out.save();
      setResult(new Blob([bytes as unknown as BlobPart], { type: "application/pdf" }));
    } catch {
      setErr(S.error);
    }
    setBusy(false);
  }

  return (
    <div className="tool-stack">
      <FileDrop accept="image/png,image/jpeg" multiple onFiles={addFiles} label={S.drop} />
      {files.length > 0 ? (
        <ol className="tool-list">
          {files.map((f, i) => (
            <li className="tool-row" key={f.name + i}>
              <span className="tool-row-title">{i + 1}. {f.name}</span>
              <span className="tool-row-actions">
                <button type="button" className="mini-action" onClick={() => move(i, -1)} disabled={i === 0} aria-label={S.moveUp}>↑</button>
                <button type="button" className="mini-action" onClick={() => move(i, 1)} disabled={i === files.length - 1} aria-label={S.moveDown}>↓</button>
                <button type="button" className="mini-action danger-action" onClick={() => setFiles((prev) => prev.filter((_, k) => k !== i))} aria-label={S.remove}>✕</button>
              </span>
            </li>
          ))}
        </ol>
      ) : null}
      {err ? <ErrorNote message={err} /> : null}
      <div className="tool-actions">
        <button type="button" className="button button-primary" onClick={build} disabled={files.length === 0 || busy}>
          {busy ? S.processing : `${S.process} (${files.length})`}
        </button>
        {files.length > 0 ? (
          <button type="button" className="button button-secondary" onClick={() => { setFiles([]); setResult(null); }}>{S.clear}</button>
        ) : null}
      </div>
      {result ? (
        <div className="panel tool-panel tool-result-box">
          <DownloadButton blob={result} filename="nexaos-images.pdf" label={S.download} />
        </div>
      ) : null}
    </div>
  );
}
