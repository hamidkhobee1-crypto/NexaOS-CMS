// Compound interest projection — ported from the FreeKit interest tool.
import { useMemo, useState } from "react";
import type { ToolProps } from "../kit.client";
import { StatRow } from "../kit.client";

const T = {
  fa: { principal: "سرمایه اولیه", monthly: "آورده ماهانه", rate: "نرخ سود سالانه (%)", years: "تعداد سال", freq: "دوره مرکب‌سازی", freqMonthly: "ماهانه", quarterly: "فصلی", yearly: "سالانه", final: "مبلغ نهایی", contributed: "جمع آورده‌ها", growth: "سود حاصل" },
  en: { principal: "Initial principal", monthly: "Monthly contribution", rate: "Annual rate (%)", years: "Years", freq: "Compounding", freqMonthly: "Monthly", quarterly: "Quarterly", yearly: "Yearly", final: "Final balance", contributed: "Total contributed", growth: "Growth" },
} as const;

function money(n: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

export default function CompoundInterestCalculator({ locale }: ToolProps) {
  const S = locale === "en-US" ? T.en : T.fa;
  const [principal, setPrincipal] = useState("10000");
  const [monthly, setMonthly] = useState("200");
  const [rate, setRate] = useState("7");
  const [years, setYears] = useState("10");
  const [freq, setFreq] = useState<12 | 4 | 1>(12);

  const data = useMemo(() => {
    const P = Number(principal) || 0;
    const M = Number(monthly) || 0;
    const r = (Number(rate) || 0) / 100;
    const Y = Math.min(50, Math.max(1, Math.round(Number(years) || 1)));
    const n = freq;
    const periodsPerYear = 12 / n;
    const ratePerPeriod = r / n;

    let balance = P;
    const schedule: Array<{ year: number; balance: number }> = [];
    for (let year = 1; year <= Y; year += 1) {
      for (let p = 0; p < periodsPerYear; p += 1) {
        const contribution = n === 12 ? M : n === 4 ? M * 3 : M * 12;
        balance += contribution;
        balance *= 1 + ratePerPeriod;
      }
      schedule.push({ year, balance });
    }
    const final = balance;
    const contributed = P + M * 12 * Y;
    return { final, contributed, growth: final - contributed, schedule };
  }, [principal, monthly, rate, years, freq]);

  return (
    <div className="tool-stack">
      <div className="tool-grid-2">
        <label className="tool-field">
          <span className="tool-field-label">{S.principal}</span>
          <input type="number" className="tool-input" value={principal} onChange={(event) => setPrincipal(event.target.value)} dir="ltr" />
        </label>
        <label className="tool-field">
          <span className="tool-field-label">{S.monthly}</span>
          <input type="number" className="tool-input" value={monthly} onChange={(event) => setMonthly(event.target.value)} dir="ltr" />
        </label>
        <label className="tool-field">
          <span className="tool-field-label">{S.rate}</span>
          <input type="number" className="tool-input" value={rate} onChange={(event) => setRate(event.target.value)} dir="ltr" />
        </label>
        <label className="tool-field">
          <span className="tool-field-label">{S.years}</span>
          <input type="number" className="tool-input" min={1} max={50} value={years} onChange={(event) => setYears(event.target.value)} dir="ltr" />
        </label>
        <label className="tool-field tool-field-wide">
          <span className="tool-field-label">{S.freq}</span>
          <select className="tool-input" value={freq} onChange={(event) => setFreq(Number(event.target.value) as 12 | 4 | 1)} dir="ltr">
            <option value={12}>{S.freqMonthly}</option>
            <option value={4}>{S.quarterly}</option>
            <option value={1}>{S.yearly}</option>
          </select>
        </label>
      </div>

      <div className="tool-stat-grid tool-stat-grid-3">
        <StatRow label={S.final} value={money(data.final)} tone="accent" />
        <StatRow label={S.contributed} value={money(data.contributed)} />
        <StatRow label={S.growth} value={money(data.growth)} />
      </div>

      <div className="table-wrap">
        <table>
          <thead><tr><th>{S.years}</th><th>{S.final}</th></tr></thead>
          <tbody>
            {data.schedule.map((row) => (
              <tr key={row.year}><td dir="ltr">{row.year}</td><td dir="ltr">{money(row.balance)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
