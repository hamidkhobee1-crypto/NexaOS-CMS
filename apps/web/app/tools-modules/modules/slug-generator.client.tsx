// URL slug generation — ported from the FreeKit slug generator.
import { useMemo, useState } from "react";
import type { ToolProps } from "../kit.client";
import { CopyButton } from "../kit.client";

const T = {
  fa: { input: "متن ورودی", copy: "کپی", copied: "کپی شد" },
  en: { input: "Input", copy: "Copy", copied: "Copied" },
} as const;

export default function SlugGenerator({ locale }: ToolProps) {
  const S = locale === "en-US" ? T.en : T.fa;
  const [text, setText] = useState("");

  const slug = useMemo(() => text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, ""), [text]);

  return (
    <div className="tool-stack">
      <label className="tool-field">
        <span className="tool-field-label">{S.input}</span>
        <input type="text" className="tool-input" value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      {slug ? (
        <>
          <p className="tool-pre" dir="ltr">{slug}</p>
          <div className="tool-actions">
            <CopyButton text={slug} label={S.copy} copiedLabel={S.copied} />
          </div>
        </>
      ) : null}
    </div>
  );
}
