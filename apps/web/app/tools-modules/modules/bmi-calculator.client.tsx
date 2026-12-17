// Body mass index — ported from the FreeKit BMI tool.
import { useState } from "react";
import type { ToolProps } from "../kit.client";

const T = {
  fa: { metric: "متریک", imperial: "ایمپریال", weight: "وزن", height: "قد", underweight: "کم‌وزن", normal: "نرمال", overweight: "اضافه‌وزن", obese: "چاقی" },
  en: { metric: "Metric", imperial: "Imperial", weight: "Weight", height: "Height", underweight: "Underweight", normal: "Normal", overweight: "Overweight", obese: "Obese" },
} as const;

type Unit = "metric" | "imperial";

export default function BmiCalculator({ locale }: ToolProps) {
  const S = locale === "en-US" ? T.en : T.fa;
  const [unit, setUnit] = useState<Unit>("metric");
  const [weight, setWeight] = useState("70");
  const [height, setHeight] = useState("175");

  const bmi = (() => {
    const w = Number(weight);
    const h = Number(height);
    if (!w || !h) return null;
    if (unit === "metric") {
      const m = h / 100;
      if (m <= 0) return null;
      return w / (m * m);
    }
    return (703 * w) / (h * h);
  })();

  const category = (() => {
    if (bmi === null) return null;
    if (bmi < 18.5) return { key: S.underweight, tone: "warn" as const };
    if (bmi < 25) return { key: S.normal, tone: "ok" as const };
    if (bmi < 30) return { key: S.overweight, tone: "warn" as const };
    return { key: S.obese, tone: "bad" as const };
  })();

  return (
    <div className="tool-stack">
      <div className="tool-chip-row" role="group" aria-label="Units">
        {(["metric", "imperial"] as Unit[]).map((u) => (
          <button key={u} type="button" className={`tool-chip${unit === u ? " tool-chip-active" : ""}`} onClick={() => setUnit(u)} aria-pressed={unit === u}>
            {S[u]}
          </button>
        ))}
      </div>
      <div className="tool-grid-2">
        <label className="tool-field">
          <span className="tool-field-label">{S.weight} ({unit === "metric" ? "kg" : "lb"})</span>
          <input type="number" className="tool-input" value={weight} onChange={(event) => setWeight(event.target.value)} dir="ltr" />
        </label>
        <label className="tool-field">
          <span className="tool-field-label">{S.height} ({unit === "metric" ? "cm" : "in"})</span>
          <input type="number" className="tool-input" value={height} onChange={(event) => setHeight(event.target.value)} dir="ltr" />
        </label>
      </div>
      {bmi !== null && category ? (
        <div className={`tool-stat tool-stat-accent tool-result-box tone-${category.tone}`}>
          <p className="tool-stat-value">{bmi.toFixed(1)}</p>
          <p className="tool-stat-label">{category.key}</p>
        </div>
      ) : null}
    </div>
  );
}
