// Open Graph / search preview — ported from the FreeKit OG preview tool.
import { useState } from "react";
import type { ToolProps } from "../kit.client";

const T = {
  fa: { title: "عنوان", site: "نام دامنه", description: "توضیحات", url: "آدرس صفحه", image: "آدرس تصویر", previewGoogle: "پیش‌نمایش نتیجه گوگل", previewSocial: "پیش‌نمایش کارت شبکه اجتماعی" },
  en: { title: "Title", site: "Domain", description: "Description", url: "Page URL", image: "Image URL", previewGoogle: "Google result preview", previewSocial: "Social card preview" },
} as const;

export default function OgPreview({ locale }: ToolProps) {
  const S = locale === "en-US" ? T.en : T.fa;
  const [title, setTitle] = useState("NexaOS — Modular Website OS");
  const [description, setDescription] = useState(locale === "en-US" ? "Independent website infrastructure with a modular core." : "زیرساخت مستقل وب‌سایت با هسته ماژولار.");
  const [site, setSite] = useState("example.com");
  const [url, setUrl] = useState("https://example.com");
  const [image, setImage] = useState("");

  function hostOf(u: string): string {
    try { return new URL(u).host; } catch { return u; }
  }

  return (
    <div className="tool-stack">
      <div className="tool-grid-2">
        <label className="tool-field">
          <span className="tool-field-label">{S.title}</span>
          <input type="text" className="tool-input" value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label className="tool-field">
          <span className="tool-field-label">{S.site}</span>
          <input type="text" className="tool-input" value={site} onChange={(event) => setSite(event.target.value)} dir="ltr" />
        </label>
        <label className="tool-field tool-field-wide">
          <span className="tool-field-label">{S.description}</span>
          <textarea className="tool-textarea tool-textarea-sm" value={description} onChange={(event) => setDescription(event.target.value)} />
        </label>
        <label className="tool-field">
          <span className="tool-field-label">{S.url}</span>
          <input type="text" className="tool-input" value={url} onChange={(event) => setUrl(event.target.value)} dir="ltr" />
        </label>
        <label className="tool-field">
          <span className="tool-field-label">{S.image}</span>
          <input type="text" className="tool-input" value={image} onChange={(event) => setImage(event.target.value)} dir="ltr" placeholder="https://…/og.png" />
        </label>
      </div>

      <section aria-label={S.previewGoogle}>
        <h2 className="tool-panel-title">{S.previewGoogle}</h2>
        <div className="og-google">
          <p className="og-google-host" dir="ltr">{hostOf(url)}</p>
          <p className="og-google-title" dir="ltr">{title || "…"}</p>
          <p className="og-google-desc" dir="ltr">{description || "…"}</p>
        </div>
      </section>

      <section aria-label={S.previewSocial}>
        <h2 className="tool-panel-title">{S.previewSocial}</h2>
        <div className="og-social">
          {image ? (
            <img src={image} alt="og preview" className="og-social-image" onError={(event) => { event.currentTarget.style.display = "none"; }} />
          ) : (
            <div className="og-social-placeholder"><span>{site}</span></div>
          )}
          <div className="og-social-body">
            <p className="og-google-host" dir="ltr">{hostOf(url)}</p>
            <p className="og-social-title" dir="ltr">{title || "…"}</p>
            <p className="og-google-desc" dir="ltr">{description || "…"}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
