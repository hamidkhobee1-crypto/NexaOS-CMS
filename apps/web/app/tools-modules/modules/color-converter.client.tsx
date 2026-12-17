// Color conversion — ported from the FreeKit color converter.
import { useMemo, useState } from "react";
import type { ToolProps } from "../kit.client";
import { CopyButton } from "../kit.client";

const T = {
  fa: { copy: "کپی", copied: "کپی شد", picker: "انتخاب رنگ", preview: "پیش‌نمایش رنگ" },
  en: { copy: "Copy", copied: "Copied", picker: "Pick a color", preview: "Color preview" },
} as const;

type Color = { hex: string; r: number; g: number; b: number; h: number; s: number; l: number };

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  let h = hex.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rr = r / 255, gg = g / 255, bb = b / 255;
  const max = Math.max(rr, gg, bb), min = Math.min(rr, gg, bb);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rr) h = (gg - bb) / d + (gg < bb ? 6 : 0);
    else if (max === gg) h = (bb - rr) / d + 2;
    else h = (rr - gg) / d + 4;
    h *= 60;
  }
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}

function toColor(hex: string): Color | null {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const [h, s, l] = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const normalized = "#" + hex.trim().replace(/^#/, "").replace(/^([0-9a-f]{3})$/i, (m) => m.split("").map((c) => c + c).join("")).toLowerCase();
  return { hex: normalized, ...rgb, h, s, l };
}

function parseInput(input: string): Color | null {
  const t = input.trim();
  let m: RegExpMatchArray | null;
  if ((m = t.match(/^#?[0-9a-f]{3}([0-9a-f]{3})?$/i))) return toColor(t);
  if ((m = t.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i))) {
    const hex = "#" + [m[1], m[2], m[3]].map((v) => Number(v).toString(16).padStart(2, "0")).join("");
    return toColor(hex);
  }
  if ((m = t.match(/hsla?\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%/i))) {
    const H = Number(m[1]) / 360, S = Number(m[2]) / 100, L = Number(m[3]) / 100;
    const f = (n: number) => {
      const k = (n + H * 12) % 12;
      const a = S * Math.min(L, 1 - L);
      return Math.round(255 * (L - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
    };
    return toColor("#" + [f(0), f(8), f(4)].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join(""));
  }
  return null;
}

export default function ColorConverter({ locale }: ToolProps) {
  const S = locale === "en-US" ? T.en : T.fa;
  const [input, setInput] = useState("#22d3ee");
  const color = useMemo(() => parseInput(input), [input]);
  const rgbText = color ? `rgb(${color.r}, ${color.g}, ${color.b})` : "";
  const hslText = color ? `hsl(${color.h}, ${color.s}%, ${color.l}%)` : "";

  return (
    <div className="tool-stack">
      <div className="tool-inline-row">
        <input type="color" className="tool-color-picker" value={color ? color.hex : "#22d3ee"} onChange={(event) => setInput(event.target.value)} aria-label={S.picker} />
        <label className="tool-field tool-field-wide">
          <span className="tool-field-label">HEX / RGB / HSL</span>
          <input type="text" className={`tool-input${!color && input ? " tool-input-invalid" : ""}`} value={input} onChange={(event) => setInput(event.target.value)} dir="ltr" placeholder="#22d3ee | rgb(34,211,238) | hsl(186,84%,54%)" />
        </label>
      </div>
      {color ? (
        <>
          <div className="tool-swatch-preview" style={{ backgroundColor: color.hex }} role="img" aria-label={S.preview} />
          <div className="tool-stack">
            {[color.hex, rgbText, hslText].map((value) => (
              <div className="tool-row" key={value}>
                <span className="tool-mono" dir="ltr">{value}</span>
                <CopyButton text={value} label={S.copy} copiedLabel={S.copied} />
              </div>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
