// Meta tag generation — ported from the FreeKit meta tag generator.
import { useMemo, useState } from "react";
import type { ToolProps } from "../kit.client";
import { CopyButton } from "../kit.client";

const T = {
  fa: { pageTitle: "عنوان صفحه", description: "توضیحات", siteUrl: "آدرس صفحه", image: "آدرس تصویر OG", siteName: "نام سایت", twitter: "شناسه توییتر (X)", copy: "کپی کد", copied: "کپی شد", note: "کد را داخل <head> صفحه قرار دهید." },
  en: { pageTitle: "Page title", description: "Description", siteUrl: "Page URL", image: "OG image URL", siteName: "Site name", twitter: "Twitter (X) handle", copy: "Copy code", copied: "Copied", note: "Paste this inside the page <head>." },
} as const;

export default function MetaTagGenerator({ locale }: ToolProps) {
  const S = locale === "en-US" ? T.en : T.fa;
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [image, setImage] = useState("");
  const [siteName, setSiteName] = useState("");
  const [twitter, setTwitter] = useState("");

  const code = useMemo(() => {
    const esc = (s: string) => s.replace(/"/g, "&quot;");
    const lines: string[] = [];
    lines.push("<title>" + (title || "Your page title") + "</title>");
    lines.push('<meta name="description" content="' + esc(description) + '" />');
    if (url) lines.push('<link rel="canonical" href="' + esc(url) + '" />');
    lines.push("");
    lines.push("<!-- Open Graph -->");
    lines.push('<meta property="og:type" content="website" />');
    if (siteName) lines.push('<meta property="og:site_name" content="' + esc(siteName) + '" />');
    lines.push('<meta property="og:title" content="' + esc(title) + '" />');
    lines.push('<meta property="og:description" content="' + esc(description) + '" />');
    if (url) lines.push('<meta property="og:url" content="' + esc(url) + '" />');
    if (image) lines.push('<meta property="og:image" content="' + esc(image) + '" />');
    lines.push("");
    lines.push("<!-- Twitter Card -->");
    lines.push('<meta name="twitter:card" content="summary_large_image" />');
    if (twitter) lines.push('<meta name="twitter:site" content="' + esc(twitter) + '" />');
    lines.push('<meta name="twitter:title" content="' + esc(title) + '" />');
    lines.push('<meta name="twitter:description" content="' + esc(description) + '" />');
    if (image) lines.push('<meta name="twitter:image" content="' + esc(image) + '" />');
    return lines.join("\n");
  }, [title, description, url, image, siteName, twitter]);

  const fields: Array<[string, string, (value: string) => void]> = [
    [S.pageTitle, title, setTitle],
    [S.description, description, setDescription],
    [S.siteUrl, url, setUrl],
    [S.image, image, setImage],
    [S.siteName, siteName, setSiteName],
    [S.twitter, twitter, setTwitter],
  ];

  return (
    <div className="tool-stack">
      <div className="tool-grid-2">
        {fields.map(([label, val, set]) => (
          <label className="tool-field" key={label}>
            <span className="tool-field-label">{label}</span>
            <input type="text" className="tool-input" value={val} onChange={(event) => set(event.target.value)} />
          </label>
        ))}
      </div>
      <p className="muted tool-note">{S.note}</p>
      <pre className="tool-pre tool-pre-scroll" dir="ltr">{code}</pre>
      <div className="tool-actions">
        <CopyButton text={code} label={S.copy} copiedLabel={S.copied} />
      </div>
    </div>
  );
}
