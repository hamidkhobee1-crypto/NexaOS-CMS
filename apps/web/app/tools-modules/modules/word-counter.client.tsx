// Live text statistics — ported from the FreeKit word counter.
import { useMemo, useState } from "react";
import type { ToolProps } from "../kit.client";

const T = {
  fa: { input: "متن ورودی", words: "کلمه", chars: "نویسه", charsNoSpaces: "نویسه بدون فاصله", sentences: "جمله", paragraphs: "پاراگراف", readingTime: "زمان مطالعه", min: "دقیقه" },
  en: { input: "Your text", words: "Words", chars: "Characters", charsNoSpaces: "No spaces", sentences: "Sentences", paragraphs: "Paragraphs", readingTime: "Reading time", min: "min" },
} as const;

export default function WordCounter({ locale }: ToolProps) {
  const S = locale === "en-US" ? T.en : T.fa;
  const [text, setText] = useState("");

  const stats = useMemo(() => {
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const chars = text.length;
    const charsNoSpaces = text.replace(/\s/g, "").length;
    const sentences = text.trim() ? text.split(/[.!?…]+(?:\s|$)/).filter((s) => s.trim().length > 0).length : 0;
    const paragraphs = text.trim() ? text.split(/\n{2,}/).filter((p) => p.trim().length > 0).length : 0;
    const minutes = words === 0 ? 0 : Math.max(1, Math.round(words / 200));
    return { words, chars, charsNoSpaces, sentences, paragraphs, minutes };
  }, [text]);

  const items: Array<[string, string]> = [
    [S.words, String(stats.words)],
    [S.chars, String(stats.chars)],
    [S.charsNoSpaces, String(stats.charsNoSpaces)],
    [S.sentences, String(stats.sentences)],
    [S.paragraphs, String(stats.paragraphs)],
    [S.readingTime, `${stats.minutes} ${S.min}`],
  ];

  return (
    <div className="tool-stack">
      <label className="tool-field">
        <span className="tool-field-label">{S.input}</span>
        <textarea className="tool-textarea" value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <div className="tool-stat-grid">
        {items.map(([label, value]) => (
          <div className="tool-stat tool-stat-accent" key={label}>
            <p className="tool-stat-value">{value}</p>
            <p className="tool-stat-label">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
