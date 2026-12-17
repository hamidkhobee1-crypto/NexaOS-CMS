// Unit conversion — ported from the FreeKit unit converter.
import { useMemo, useState } from "react";
import type { ToolProps } from "../kit.client";

const T = {
  fa: { input: "ورودی", result: "نتیجه", length: "طول", weight: "وزن", temperature: "دما", swap: "جابجایی" },
  en: { input: "Input", result: "Result", length: "Length", weight: "Weight", temperature: "Temperature", swap: "Swap" },
} as const;

type Cat = "length" | "weight" | "temperature";

const LENGTH: Record<string, number> = { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 };
const WEIGHT: Record<string, number> = { kg: 1, g: 0.001, t: 1000, lb: 0.45359237, oz: 0.0283495231 };

const UNIT_LABELS: Record<string, string> = {
  m: "m", km: "km", cm: "cm", mm: "mm", mi: "mi", yd: "yd", ft: "ft", in: "in",
  kg: "kg", g: "g", t: "t", lb: "lb", oz: "oz", c: "°C", f: "°F", k: "K",
};

function convert(value: number, cat: Cat, from: string, to: string): number | null {
  if (isNaN(value)) return null;
  if (cat === "length") return (value * LENGTH[from]) / LENGTH[to];
  if (cat === "weight") return (value * WEIGHT[from]) / WEIGHT[to];
  const c = from === "c" ? value : from === "f" ? ((value - 32) * 5) / 9 : value - 273.15;
  return to === "c" ? c : to === "f" ? (c * 9) / 5 + 32 : c + 273.15;
}

export default function UnitConverter({ locale }: ToolProps) {
  const S = locale === "en-US" ? T.en : T.fa;
  const [cat, setCat] = useState<Cat>("length");
  const [value, setValue] = useState("1");
  const [from, setFrom] = useState("m");
  const [to, setTo] = useState("ft");

  const cats: Cat[] = ["length", "weight", "temperature"];
  const units = useMemo(() => {
    if (cat === "length") return Object.keys(LENGTH);
    if (cat === "weight") return Object.keys(WEIGHT);
    return ["c", "f", "k"];
  }, [cat]);

  function switchCat(next: Cat) {
    setCat(next);
    if (next === "length") { setFrom("m"); setTo("ft"); }
    if (next === "weight") { setFrom("kg"); setTo("lb"); }
    if (next === "temperature") { setFrom("c"); setTo("f"); }
  }

  const result = convert(Number(value), cat, from, to);
  const formatted = result === null ? "" : new Intl.NumberFormat("en-US", { maximumSignificantDigits: 8 }).format(result);

  return (
    <div className="tool-stack">
      <div className="tool-chip-row">
        {cats.map((c) => (
          <button key={c} type="button" className={`tool-chip${cat === c ? " tool-chip-active" : ""}`} onClick={() => switchCat(c)} aria-pressed={cat === c}>
            {S[c]}
          </button>
        ))}
      </div>
      <div className="tool-convert-grid">
        <div className="tool-stack">
          <label className="tool-field">
            <span className="tool-field-label">{S.input}</span>
            <input type="number" className="tool-input" value={value} onChange={(event) => setValue(event.target.value)} dir="ltr" />
          </label>
          <select className="tool-input" value={from} onChange={(event) => setFrom(event.target.value)} dir="ltr" aria-label="From unit">
            {units.map((u) => <option key={u} value={u}>{UNIT_LABELS[u]}</option>)}
          </select>
        </div>
        <button type="button" className="button button-secondary tool-swap" aria-label={S.swap} onClick={() => { setFrom(to); setTo(from); }}>⇄</button>
        <div className="tool-stack">
          <label className="tool-field">
            <span className="tool-field-label">{S.result}</span>
            <input readOnly className="tool-input tool-input-accent" value={formatted} dir="ltr" />
          </label>
          <select className="tool-input" value={to} onChange={(event) => setTo(event.target.value)} dir="ltr" aria-label="To unit">
            {units.map((u) => <option key={u} value={u}>{UNIT_LABELS[u]}</option>)}
          </select>
        </div>
      </div>
    </div>
  );
}
