// Image resizing — ported from the FreeKit image resizer.
import { useEffect, useState } from "react";
import type { ToolProps } from "../kit.client";
import { DownloadButton, ErrorNote, FileDrop } from "../kit.client";

const T = {
  fa: { drop: "تصویر را انتخاب یا اینجا رها کنید", width: "عرض", height: "ارتفاع", keepAspect: "حفظ نسبت", process: "تغییر اندازه", processing: "در حال پردازش…", error: "پردازش فایل ناموفق بود.", download: "دانلود" },
  en: { drop: "Choose or drop an image", width: "Width", height: "Height", keepAspect: "Keep aspect ratio", process: "Resize", processing: "Processing…", error: "Could not process the file.", download: "Download" },
} as const;

export default function ImageResizer({ locale }: ToolProps) {
  const S = locale === "en-US" ? T.en : T.fa;
  const [file, setFile] = useState<File | null>(null);
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const [ratio, setRatio] = useState(1);
  const [lock, setLock] = useState(true);
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);

  async function onFiles(files: File[]) {
    const f = files[0];
    setFile(f || null);
    setResult(null);
    if (!f) return;
    try {
      const img = await createImageBitmap(f);
      setDims({ w: img.width, h: img.height });
      setRatio(img.width / img.height);
    } catch {
      setErr(S.error);
    }
  }

  function setW(w: number) {
    setDims((d) => (d ? { w, h: lock ? Math.max(1, Math.round(w / ratio)) : d.h } : d));
  }
  function setH(h: number) {
    setDims((d) => (d ? { w: lock ? Math.max(1, Math.round(h * ratio)) : d.w, h } : d));
  }

  async function process() {
    if (!file || !dims) return;
    setBusy(true);
    setErr("");
    try {
      const img = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      canvas.width = dims.w;
      canvas.height = dims.h;
      const ctx = canvas.getContext("2d")!;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, dims.w, dims.h);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("encode failed");
      setResult((prev) => {
        if (prev) URL.revokeObjectURL(prev.url);
        return { blob, url: URL.createObjectURL(blob) };
      });
    } catch {
      setErr(S.error);
    }
    setBusy(false);
  }

  return (
    <div className="tool-stack">
      <FileDrop accept="image/*" onFiles={onFiles} label={S.drop} />
      {dims ? (
        <div className="tool-grid-3">
          <label className="tool-field">
            <span className="tool-field-label">{S.width}</span>
            <input type="number" className="tool-input" min={1} value={dims.w} onChange={(event) => setW(Math.max(1, Number(event.target.value) || 1))} dir="ltr" />
          </label>
          <label className="tool-field">
            <span className="tool-field-label">{S.height}</span>
            <input type="number" className="tool-input" min={1} value={dims.h} onChange={(event) => setH(Math.max(1, Number(event.target.value) || 1))} dir="ltr" />
          </label>
          <label className="tool-check tool-check-end">
            <input type="checkbox" checked={lock} onChange={(event) => setLock(event.target.checked)} /> {S.keepAspect}
          </label>
        </div>
      ) : null}
      {err ? <ErrorNote message={err} /> : null}
      <div className="tool-actions">
        <button type="button" className="button button-primary" onClick={process} disabled={!file || busy}>
          {busy ? S.processing : S.process}
        </button>
      </div>
      {result ? (
        <div className="panel tool-panel tool-result-box">
          <img src={result.url} alt="resized preview" className="tool-preview" />
          <DownloadButton blob={result.blob} filename={file ? `${file.name.replace(/\.[^.]+$/, "")}-${dims?.w}x${dims?.h}.png` : "resized.png"} label={S.download} />
        </div>
      ) : null}
    </div>
  );
}
