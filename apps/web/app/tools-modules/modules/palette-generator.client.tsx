// Palette generation — ported from the FreeKit palette generator.
import { useState } from "react";
import type { ToolProps } from "../kit.client";

const T = {
  fa: { generate: "پالت جدید", clickToCopy: "برای کپی هر رنگ روی آن کلیک کنید.", copied: "کپی شد", schemes: { analogous: "همسایه", complementary: "مکمل", triadic: "سه‌گانه", monochrome: "تک‌رنگ" } },
  en: { generate: "New palette", clickToCopy: "Click any swatch to copy its hex code.", copied: "Copied", schemes: { analogous: "Analogous", complementary: "Complementary", triadic: "Triadic", monochrome: "Monochrome" } },
} as const;

type Scheme = "analogous" | "complementary" | "triadic" | "monochrome";

function hslToHex(h: number, s: number, l: number): string {
  const H = (((h % 360) + 360) % 360) / 360;
  const S = s / 100;
  const L = l / 100;
  const a = S * Math.min(L, 1 - L);
  const f = (n: number) => {
    const k = (n + H * 12) % 12;
    const v = Math.round(255 * (L - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
    return Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0");
  };
  return "#" + [f(0), f(8), f(4)].join("");
}

function buildPalette(hue: number, scheme: Scheme): string[] {
  switch (scheme) {
    case "analogous":
      return [hslToHex(hue - 24, 70, 38), hslToHex(hue - 12, 72, 52), hslToHex(hue, 75, 62), hslToHex(hue + 12, 70, 45), hslToHex(hue + 24, 65, 32)];
    case "complementary":
      return [hslToHex(hue, 75, 55), hslToHex(hue, 70, 40), hslToHex(hue, 60, 68), hslToHex(hue + 180, 75, 55), hslToHex(hue + 180, 65, 35)];
    case "triadic":
      return [hslToHex(hue, 75, 55), hslToHex(hue + 120, 70, 52), hslToHex(hue + 240, 70, 52), hslToHex(hue, 65, 30), hslToHex(hue + 120, 55, 75)];
    case "monochrome":
      return [hslToHex(hue, 70, 22), hslToHex(hue, 72, 36), hslToHex(hue, 75, 50), hslToHex(hue, 68, 66), hslToHex(hue, 55, 84)];
  }
}

const SCHEMES: Scheme[] = ["analogous", "complementary", "triadic", "monochrome"];

export default function PaletteGenerator({ locale }: ToolProps) {
  const S = locale === "en-US" ? T.en : T.fa;
  // Deterministic initial hue avoids SSR/CSR hydration mismatch; random hue only on user action.
  const [hue, setHue] = useState(210);
  const [scheme, setScheme] = useState<Scheme>("analogous");
  const [copiedHex, setCopiedHex] = useState("");

  const palette = buildPalette(hue, scheme);

  async function copy(hex: string) {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      setTimeout(() => setCopiedHex(""), 1500);
    } catch { /* clipboard unavailable */ }
  }

  return (
    <div className="tool-stack">
      <div className="tool-inline-row">
        <button type="button" className="button button-primary" onClick={() => setHue(Math.floor(Math.random() * 360))}>{S.generate}</button>
        <div className="tool-chip-row">
          {SCHEMES.map((s) => (
            <button key={s} type="button" className={`tool-chip${scheme === s ? " tool-chip-active" : ""}`} onClick={() => setScheme(s)} aria-pressed={scheme === s}>
              {S.schemes[s]}
            </button>
          ))}
        </div>
      </div>
      <div className="tool-swatch-grid">
        {palette.map((hex, i) => (
          <button key={hex + i} type="button" className="tool-swatch" onClick={() => copy(hex)} aria-label={`${hex}`}>
            <span className="tool-swatch-color" style={{ backgroundColor: hex }} />
            <span className="tool-mono tool-swatch-hex" dir="ltr">{copiedHex === hex ? S.copied : hex}</span>
          </button>
        ))}
      </div>
      <p className="muted tool-note">{S.clickToCopy}</p>
    </div>
  );
}
