// PDF merging — ported from the FreeKit merge tool (pdf-lib is lazy-loaded).
import { useState } from "react";
import type { ToolProps } from "../kit.client";
import { DownloadButton, ErrorNote, FileDrop } from "../kit.client";

const T = {
  fa: { drop: "فایل‌های PDF را انتخاب یا اینجا رها کنید (چندتایی)", process: "ادغام", processing: "در حال پردازش…", clear: "پاک‌کردن", error: "پردازش فایل‌ها ناموفق بود.", invalidFile: "فایل PDF معتبر نیست.", download: "دانلود", moveUp: "بالا", moveDown: "پایین", remove: "حذف" },
  en: { drop: "Choose or drop PDF files (multiple)", process: "Merge", processing: "Processing…", clear: "Clear", error: "Could not process the files.", invalidFile: "Invalid PDF file.", download: "Download", moveUp: "Move up", moveDown: "Move down", remove: "Remove" },
} as const;

export default function MergePdf({ locale }: ToolProps) {
  const S = locale === "en-US" ? T.en : T.fa;
  const [files, setFiles] = useState<File[]>([]);
  const [result, setResult] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  function addFiles(list: File[]) {
    const pdfs = list.filter((f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"));
    if (pdfs.length === 0) {
      setErr(S.invalidFile);
      return;
    }
    setErr("");
    setFiles((prev) => [...prev, ...pdfs]);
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

  async function merge() {
    if (files.length < 2) return;
    setBusy(true);
    setErr("");
    try {
      const { PDFDocument } = await import("pdf-lib");
      const out = await PDFDocument.create();
      for (const f of files) {
        const src = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
        const pages = await out.copyPages(src, src.getPageIndices());
        pages.forEach((p) => out.addPage(p));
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
      <FileDrop accept="application/pdf,.pdf" multiple onFiles={addFiles} label={S.drop} />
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
        <button type="button" className="button button-primary" onClick={merge} disabled={files.length < 2 || busy}>
          {busy ? S.processing : `${S.process} (${files.length})`}
        </button>
        {files.length > 0 ? (
          <button type="button" className="button button-secondary" onClick={() => { setFiles([]); setResult(null); }}>{S.clear}</button>
        ) : null}
      </div>
      {result ? (
        <div className="panel tool-panel tool-result-box">
          <DownloadButton blob={result} filename="nexaos-merged.pdf" label={S.download} />
        </div>
      ) : null}
    </div>
  );
}
