// Duplicate line removal — ported from the FreeKit duplicate remover.
import { useMemo, useState } from "react";
import type { ToolProps } from "../kit.client";
import { CopyButton, StatRow } from "../kit.client";

const T = {
  fa: { input: "متن ورودی", output: "خروجی", copy: "کپی", copied: "کپی شد", ignoreCase: "بدون توجه به بزرگی حروف", trim: "حذف فاصله‌های ابتدا و انتها", removed: "حذف‌شده" },
  en: { input: "Input", output: "Output", copy: "Copy", copied: "Copied", ignoreCase: "Ignore case", trim: "Trim lines", removed: "Removed" },
} as const;

export default function DuplicateLineRemover({ locale }: ToolProps) {
  const S = locale === "en-US" ? T.en : T.fa;
  const [input, setInput] = useState("");
  const [ignoreCase, setIgnoreCase] = useState(true);
  const [trim, setTrim] = useState(true);

  const result = useMemo(() => {
    const lines = input.split(/\r?\n/);
    const seen = new Set<string>();
    const out: string[] = [];
    for (const line of lines) {
      let key = line;
      if (trim) key = key.trim();
      if (ignoreCase) key = key.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(trim ? line.trim() : line);
      }
    }
    return { text: out.join("\n"), total: lines.length, unique: out.length, removed: lines.length - out.length };
  }, [input, ignoreCase, trim]);

  return (
    <div className="tool-stack">
      <label className="tool-field">
        <span className="tool-field-label">{S.input}</span>
        <textarea className="tool-textarea" value={input} onChange={(event) => setInput(event.target.value)} />
      </label>
      <div className="tool-check-row">
        <label className="tool-check"><input type="checkbox" checked={ignoreCase} onChange={(event) => setIgnoreCase(event.target.checked)} /> {S.ignoreCase}</label>
        <label className="tool-check"><input type="checkbox" checked={trim} onChange={(event) => setTrim(event.target.checked)} /> {S.trim}</label>
      </div>
      {input ? (
        <>
          <div className="tool-stat-grid tool-stat-grid-3">
            <StatRow label={S.input} value={String(result.total)} />
            <StatRow label={S.output} value={String(result.unique)} tone="accent" />
            <StatRow label={S.removed} value={`−${result.removed}`} />
          </div>
          <textarea className="tool-textarea" readOnly value={result.text} aria-label={S.output} />
          <div className="tool-actions">
            <CopyButton text={result.text} label={S.copy} copiedLabel={S.copied} />
          </div>
        </>
      ) : null}
    </div>
  );
}
