// Image compression — ported from the FreeKit image compressor.
import { useEffect, useState } from "react";
import type { ToolProps } from "../kit.client";
import { DownloadButton, ErrorNote, FileDrop } from "../kit.client";

const T = {
  fa: { drop: "تصویر را انتخاب یا اینجا رها کنید", quality: "کیفیت", targetFormat: "فرمت خروجی", process: "فشرده‌سازی", processing: "در حال پردازش…", originalSize: "حجم اصلی", newSize: "حجم جدید", saved: "کاهش", error: "پردازش فایل ناموفق بود.", download: "دانلود", invalidFile: "فایل معتبر نیست." },
  en: { drop: "Choose or drop an image", quality: "Quality", targetFormat: "Output format", process: "Compress", processing: "Processing…", originalSize: "Original", newSize: "New size", saved: "saved", error: "Could not process the file.", download: "Download", invalidFile: "Invalid file." },
} as const;

type Result = { blob: Blob; url: string; name: string };

export default function ImageCompressor({ locale }: ToolProps) {
  const S = locale === "en-US" ? T.en : T.fa;
  const [file, setFile] = useState<File | null>(null);
  const [quality, setQuality] = useState(80);
  const [format, setFormat] = useState<"image/webp" | "image/jpeg">("image/webp");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);

  async function process() {
    if (!file) return;
    setBusy(true);
    setErr("");
    try {
      const img = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      canvas.getContext("2d")!.drawImage(img, 0, 0);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, format, quality / 100));
      if (!blob) throw new Error("encode failed");
      const ext = format === "image/webp" ? "webp" : "jpg";
      const base = file.name.replace(/\.[^.]+$/, "");
      setResult((prev) => {
        if (prev) URL.revokeObjectURL(prev.url);
        return { blob, url: URL.createObjectURL(blob), name: `${base}-min.${ext}` };
      });
    } catch {
      setErr(S.error);
    }
    setBusy(false);
  }

  const saved = result && file ? Math.max(0, Math.round((1 - result.blob.size / file.size) * 100)) : 0;

  return (
    <div className="tool-stack">
      <FileDrop accept="image/*" onFiles={(files) => { setFile(files[0] || null); setResult(null); }} label={S.drop} />
      {file ? (
        <div className="tool-grid-2">
          <label className="tool-field">
            <span className="tool-field-label">{S.quality}: {quality}%</span>
            <input type="range" className="tool-range" min={10} max={95} value={quality} onChange={(event) => setQuality(Number(event.target.value))} />
          </label>
          <label className="tool-field">
            <span className="tool-field-label">{S.targetFormat}</span>
            <select className="tool-input" value={format} onChange={(event) => setFormat(event.target.value as "image/webp" | "image/jpeg")}>
              <option value="image/webp">WebP</option>
              <option value="image/jpeg">JPEG</option>
            </select>
          </label>
        </div>
      ) : null}
      {err ? <ErrorNote message={err} /> : null}
      <div className="tool-actions">
        <button type="button" className="button button-primary" onClick={process} disabled={!file || busy}>
          {busy ? S.processing : S.process}
        </button>
        {file ? <span className="muted">{S.originalSize}: {(file.size / 1024).toFixed(1)} KB</span> : null}
        {result ? <span className="tool-ok">{S.newSize}: {(result.blob.size / 1024).toFixed(1)} KB ({saved}% {S.saved})</span> : null}
      </div>
      {result ? (
        <div className="panel tool-panel tool-result-box">
          <img src={result.url} alt="compressed preview" className="tool-preview" />
          <DownloadButton blob={result.blob} filename={result.name} label={S.download} />
        </div>
      ) : null}
    </div>
  );
}
