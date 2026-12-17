// Percentage calculator — ported from the FreeKit percentage tool.
import { useState } from "react";
import type { ToolProps } from "../kit.client";

const T = {
  fa: { ofTitle: "X درصد از Y", isWhatTitle: "X چند درصد از Y است؟", changeTitle: "درصد تغییرات", from: "از", to: "تا", increase: "افزایش", decrease: "کاهش" },
  en: { ofTitle: "X percent of Y", isWhatTitle: "X is what percent of Y?", changeTitle: "Percent change", from: "From", to: "To", increase: "increase", decrease: "decrease" },
} as const;

function fmt(n: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 }).format(n);
}

export default function PercentageCalculator({ locale }: ToolProps) {
  const S = locale === "en-US" ? T.en : T.fa;
  const [ofX, setOfX] = useState("");
  const [ofY, setOfY] = useState("");
  const [isX, setIsX] = useState("");
  const [isY, setIsY] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const ofResult = ofX && ofY && !isNaN(Number(ofX)) && !isNaN(Number(ofY)) ? fmt((Number(ofX) / 100) * Number(ofY)) : null;
  const isResult = isX && isY && !isNaN(Number(isX)) && !isNaN(Number(isY)) && Number(isY) !== 0 ? fmt((Number(isX) / Number(isY)) * 100) : null;
  const changeResult = from && to && !isNaN(Number(from)) && !isNaN(Number(to)) && Number(from) !== 0 ? ((Number(to) - Number(from)) / Math.abs(Number(from))) * 100 : null;

  return (
    <div className="tool-stack">
      <section className="panel tool-panel">
        <h2 className="tool-panel-title">{S.ofTitle}</h2>
        <div className="tool-inline-row">
          <input type="number" className="tool-input tool-input-sm" value={ofX} onChange={(event) => setOfX(event.target.value)} placeholder="X" dir="ltr" />
          <span className="tool-inline-symbol">%</span>
          <input type="number" className="tool-input" value={ofY} onChange={(event) => setOfY(event.target.value)} placeholder="Y" dir="ltr" />
          <span className="tool-inline-result" dir="ltr">{ofResult !== null ? `= ${ofResult}` : ""}</span>
        </div>
      </section>

      <section className="panel tool-panel">
        <h2 className="tool-panel-title">{S.isWhatTitle}</h2>
        <div className="tool-inline-row">
          <input type="number" className="tool-input tool-input-sm" value={isX} onChange={(event) => setIsX(event.target.value)} placeholder="X" dir="ltr" />
          <input type="number" className="tool-input" value={isY} onChange={(event) => setIsY(event.target.value)} placeholder="Y" dir="ltr" />
          <span className="tool-inline-result" dir="ltr">{isResult !== null ? `= ${isResult}%` : ""}</span>
        </div>
      </section>

      <section className="panel tool-panel">
        <h2 className="tool-panel-title">{S.changeTitle}</h2>
        <div className="tool-inline-row">
          <label className="tool-field">
            <span className="tool-field-label">{S.from}</span>
            <input type="number" className="tool-input" value={from} onChange={(event) => setFrom(event.target.value)} dir="ltr" />
          </label>
          <label className="tool-field">
            <span className="tool-field-label">{S.to}</span>
            <input type="number" className="tool-input" value={to} onChange={(event) => setTo(event.target.value)} dir="ltr" />
          </label>
          <span className="tool-inline-result" dir="ltr">
            {changeResult !== null ? `${changeResult >= 0 ? "+" : ""}${fmt(changeResult)}% (${changeResult >= 0 ? S.increase : S.decrease})` : ""}
          </span>
        </div>
      </section>
    </div>
  );
}
