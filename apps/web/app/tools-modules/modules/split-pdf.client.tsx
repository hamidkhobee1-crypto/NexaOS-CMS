// PDF page extraction — ported from the FreeKit split tool (pdf-lib is lazy-loaded).
import { useState } from "react";
import type { ToolProps } from "../kit.client";
import { DownloadButton, ErrorNote, FileDrop } from "../kit.client";

const T = {
  fa: { drop: "فایل PDF را انتخاب یا اینجا رها کنید", pageRange: "محدوده صفحات (مثلاً ۱-۳ و ۵)", process: "استخراج", processing: "در حال پردازش…", clear: "پاک‌کردن", error: "پردازش فایل ناموفق بود.", invalidRange: "محدوده صفحات معتبر نیست.", download: "دانلود", pages: "صفحه" },
  en: { drop: "Choose or drop a PDF file", pageRange: "Page range (e.g. 1-3, 5)", process: "Extract", processing: "Processing…", clear: "Clear", error: "Could not process the file.", invalidRange: "Invalid page range.", download: "Download", pages: "pages" },
} as const;

function parseRange(input: string, pageCount: number): number[] | null {
  const cleaned = input.replace(/\s+/g, "");
  if (!cleaned) return null;
  const indices: number[] = [];
  for (const part of cleaned.split(",")) {
    const m = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) return null;
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    if (a < 1 || b < a || b > pageCount) return null;
    for (let p = a; p <= b; p += 1) indices.push(p - 1);
  }
  return indices.length > 0 ? indices : null;
}

export default function SplitPdf({ locale }: ToolProps) {
  const S = locale === "en-US" ? T.en : T.fa;
  const [file, setFile] = useState<File | null>(null);
  const [range, setRange] = useState("");
  const [pages, setPages] = useState(0);
  const [result, setResult] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [rangeErr, setRangeErr] = useState(false);

  async function onFiles(list: File[]) {
    const f = list[0];
    setFile(f || null);
    setResult(null);
    setPages(0);
    if (!f) return;
    try {
      const { PDFDocument } = await import("pdf-lib");
      const doc = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
      setPages(doc.getPageCount());
    } catch {
      setErr(S.error);
    }
  }

  async function split() {
    if (!file) return;
    const idx = parseRange(range, pages);
    if (!idx) {
      setRangeErr(true);
      return;
    }
    setRangeErr(false);
    setBusy(true);
    setErr("");
    try {
      const { PDFDocument } = await import("pdf-lib");
      const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
      const out = await PDFDocument.create();
      const copied = await out.copyPages(src, idx);
      copied.forEach((p) => out.addPage(p));
      const bytes = await out.save();
      setResult(new Blob([bytes as unknown as BlobPart], { type: "application/pdf" }));
    } catch {
      setErr(S.error);
    }
    setBusy(false);
  }

  return (
    <div className="tool-stack">
      <FileDrop accept="application/pdf,.pdf" onFiles={onFiles} label={S.drop} />
      {file ? (
        <>
          <p className="muted" dir="ltr">{file.name} — {pages} {S.pages}</p>
          <label className="tool-field">
            <span className="tool-field-label">{S.pageRange}</span>
            <input type="text" className={`tool-input${rangeErr ? " tool-input-invalid" : ""}`} value={range}
              onChange={(event) => { setRange(event.target.value); setRangeErr(false); }} placeholder="1-3, 5" dir="ltr" />
          </label>
          {rangeErr ? <ErrorNote message={S.invalidRange} /> : null}
          <div className="tool-actions">
            <button type="button" className="button button-primary" onClick={split} disabled={busy}>{busy ? S.processing : S.process}</button>
            <button type="button" className="button button-secondary" onClick={() => { setFile(null); setRange(""); setResult(null); setPages(0); }}>{S.clear}</button>
          </div>
        </>
      ) : null}
      {err && !rangeErr ? <ErrorNote message={err} /> : null}
      {result ? (
        <div className="panel tool-panel tool-result-box">
          <DownloadButton blob={result} filename="nexaos-extracted.pdf" label={S.download} />
        </div>
      ) : null}
    </div>
  );
}
