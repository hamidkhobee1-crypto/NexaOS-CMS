// Image to Base64 — ported from the FreeKit image-to-base64 tool.
import { useState } from "react";
import type { ToolProps } from "../kit.client";
import { CopyButton, ErrorNote, FileDrop, formatBytes } from "../kit.client";

const T = {
  fa: { drop: "تصویر را انتخاب یا اینجا رها کنید", copy: "کپی Data URI", copyRaw: "کپی Base64 خام", copied: "کپی شد", error: "خواندن فایل ناموفق بود.", invalidFile: "فایل معتبر نیست." },
  en: { drop: "Choose or drop an image", copy: "Copy data URI", copyRaw: "Copy raw Base64", copied: "Copied", error: "Could not read the file.", invalidFile: "Invalid file." },
} as const;

function formatLen(s: string): string {
  const kb = s.length / 1024;
  return kb > 1024 ? `${(kb / 1024).toFixed(2)} MB` : `${kb.toFixed(1)} KB`;
}

export default function ImageToBase64({ locale }: ToolProps) {
  const S = locale === "en-US" ? T.en : T.fa;
  const [dataUrl, setDataUrl] = useState("");
  const [raw, setRaw] = useState("");
  const [preview, setPreview] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState("");

  function onFiles(files: File[]) {
    const f = files[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setErr(S.invalidFile);
      return;
    }
    setErr("");
    setName(f.name);
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || "");
      setDataUrl(url);
      setRaw(url.split(",")[1] || "");
      setPreview(url);
    };
    reader.onerror = () => setErr(S.error);
    reader.readAsDataURL(f);
  }

  return (
    <div className="tool-stack">
      <FileDrop accept="image/*" onFiles={onFiles} label={S.drop} />
      {err ? <ErrorNote message={err} /> : null}
      {dataUrl ? (
        <>
          <div className="panel tool-panel tool-result-box">
            <img src={preview} alt={name} className="tool-preview" />
          </div>
          <div className="tool-row">
            <span className="muted">{name} — {formatLen(dataUrl)}</span>
            <CopyButton text={dataUrl} label={S.copy} copiedLabel={S.copied} />
          </div>
          <textarea readOnly className="tool-textarea" value={dataUrl} aria-label={S.copy} />
          <div className="tool-actions">
            <CopyButton text={raw} label={S.copyRaw} copiedLabel={S.copied} />
          </div>
        </>
      ) : null}
    </div>
  );
}
