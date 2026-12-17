// Case conversion — ported from the FreeKit case converter.
import { useState } from "react";
import type { ToolProps } from "../kit.client";
import { CopyButton } from "../kit.client";

type CaseKey = "upper" | "lower" | "title" | "sentence" | "camel" | "pascal" | "snake" | "kebab";

const T = {
  fa: {
    input: "متن ورودی", output: "خروجی", copy: "کپی", copied: "کپی شد", apply: "اعمال روی ورودی",
    modes: { upper: "UPPERCASE", lower: "lowercase", title: "Title Case", sentence: "Sentence case", camel: "camelCase", pascal: "PascalCase", snake: "snake_case", kebab: "kebab-case" } as Record<CaseKey, string>,
  },
  en: {
    input: "Input", output: "Output", copy: "Copy", copied: "Copied", apply: "Apply to input",
    modes: { upper: "UPPERCASE", lower: "lowercase", title: "Title Case", sentence: "Sentence case", camel: "camelCase", pascal: "PascalCase", snake: "snake_case", kebab: "kebab-case" } as Record<CaseKey, string>,
  },
} as const;

function words(text: string): string[] {
  return text.replace(/([a-z0-9])([A-Z])/g, "$1 $2").split(/[\s_\-.,;:]+/).filter(Boolean);
}

function transform(text: string, mode: CaseKey): string {
  const w = words(text);
  switch (mode) {
    case "upper": return text.toUpperCase();
    case "lower": return text.toLowerCase();
    case "title": return text.toLowerCase().replace(/\S+/g, (t) => t.charAt(0).toUpperCase() + t.slice(1));
    case "sentence": return text.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase());
    case "camel": return w.map((word, i) => (i === 0 ? word.toLowerCase() : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())).join("");
    case "pascal": return w.map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join("");
    case "snake": return w.map((word) => word.toLowerCase()).join("_");
    case "kebab": return w.map((word) => word.toLowerCase()).join("-");
  }
}

const MODES: CaseKey[] = ["upper", "lower", "title", "sentence", "camel", "pascal", "snake", "kebab"];

export default function CaseConverter({ locale }: ToolProps) {
  const S = locale === "en-US" ? T.en : T.fa;
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");

  return (
    <div className="tool-stack">
      <label className="tool-field">
        <span className="tool-field-label">{S.input}</span>
        <textarea className="tool-textarea" value={input} onChange={(event) => setInput(event.target.value)} />
      </label>
      <div className="tool-chip-row">
        {MODES.map((mode) => (
          <button key={mode} type="button" className="tool-chip" onClick={() => setOutput(transform(input, mode))} disabled={!input}>
            {S.modes[mode]}
          </button>
        ))}
      </div>
      {output ? (
        <>
          <label className="tool-field">
            <span className="tool-field-label">{S.output}</span>
            <textarea className="tool-textarea" readOnly value={output} />
          </label>
          <div className="tool-actions">
            <CopyButton text={output} label={S.copy} copiedLabel={S.copied} />
            <button type="button" className="button button-secondary" onClick={() => setInput(output)}>{S.apply}</button>
          </div>
        </>
      ) : null}
    </div>
  );
}
