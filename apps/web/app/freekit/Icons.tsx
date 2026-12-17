// FreeKit icon set + logo + hero illustration — inline SVG, CSP-safe, no icon dependency.
import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Ico({ size = 20, children, ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>
      {children}
    </svg>
  );
}

export const IconMenu = (p: IconProps) => <Ico {...p}><path d="M4 6h16M4 12h16M4 18h16" /></Ico>;
export const IconClose = (p: IconProps) => <Ico {...p}><path d="M6 6l12 12M18 6L6 18" /></Ico>;
export const IconSearch = (p: IconProps) => <Ico {...p}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></Ico>;
export const IconSun = (p: IconProps) => <Ico {...p}><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M19.1 4.9l-1.6 1.6M6.5 17.5l-1.6 1.6" /></Ico>;
export const IconMoon = (p: IconProps) => <Ico {...p}><path d="M20.2 13.6A8.2 8.2 0 0 1 10.4 3.8a8.2 8.2 0 1 0 9.8 9.8Z" /></Ico>;
export const IconGlobe = (p: IconProps) => <Ico {...p}><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.6 2.5 3.9 5.4 3.9 8.5s-1.3 6-3.9 8.5c-2.6-2.5-3.9-5.4-3.9-8.5s1.3-6 3.9-8.5Z" /></Ico>;
export const IconChevronDown = (p: IconProps) => <Ico {...p}><path d="M6 9.5l6 6 6-6" /></Ico>;
export const IconChevronRight = (p: IconProps) => <Ico {...p}><path d="M9 6l6 6-6 6" /></Ico>;
export const IconArrowRight = (p: IconProps) => <Ico {...p}><path d="M4 12h16M14 6l6 6-6 6" /></Ico>;
export const IconRocket = (p: IconProps) => <Ico {...p}><path d="M12 15.5c5.5-3.6 7.5-8 7.8-11.3-3.3.3-7.7 2.3-11.3 7.8" /><path d="M9.5 14.5c-1.8.4-3 1.6-3.6 3.9 2.3-.6 3.5-1.8 3.9-3.6Z" /><circle cx="14.5" cy="9.5" r="1.6" /><path d="M6.8 13.2 4 14l1.8 1.8M10.8 17.2 10 20l1.8-1.8" /></Ico>;
export const IconShield = (p: IconProps) => <Ico {...p}><path d="M12 3.5 5 6v5.5c0 4.3 2.9 7.6 7 9 4.1-1.4 7-4.7 7-9V6l-7-2.5Z" /><path d="M9.2 12l2 2 3.6-3.8" /></Ico>;
export const IconInfinity = (p: IconProps) => <Ico {...p}><path d="M12 12c-1.5-2.2-3-4-5.2-4a4 4 0 0 0 0 8c2.2 0 3.7-1.8 5.2-4Zm0 0c1.5 2.2 3 4 5.2 4a4 4 0 0 0 0-8c-2.2 0-3.7 1.8-5.2 4Z" /></Ico>;
export const IconHome = (p: IconProps) => <Ico {...p}><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-5.5h-5V21H5a1 1 0 0 1-1-1v-9.5Z" /></Ico>;
export const IconGrid = (p: IconProps) => <Ico {...p}><rect x="4" y="4" width="7" height="7" rx="2" /><rect x="13" y="4" width="7" height="7" rx="2" /><rect x="4" y="13" width="7" height="7" rx="2" /><rect x="13" y="13" width="7" height="7" rx="2" /></Ico>;
export const IconFlame = (p: IconProps) => <Ico {...p}><path d="M12 3.5s5.5 4.6 5.5 9.6a5.5 5.5 0 0 1-11 0c0-2 1-3.8 2.2-5.2.3 1.2 1 2 2 2.3-.3-2.5.4-5 1.3-6.7Z" /></Ico>;
export const IconTrending = (p: IconProps) => <Ico {...p}><path d="M3.5 17.5 9 12l3.5 3.5 7-7" /><path d="M15 8.5h4.5V13" /></Ico>;
export const IconSparkles = (p: IconProps) => <Ico {...p}><path d="M12 4.5 13.6 9l4.5 1.6L13.6 12.2 12 16.7l-1.6-4.5L5.9 10.6 10.4 9 12 4.5Z" /><path d="M18.8 15.8l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Z" /></Ico>;
export const IconBook = (p: IconProps) => <Ico {...p}><path d="M4.5 5.5A2 2 0 0 1 6.5 3.5H19v15.5H6.5a2 2 0 0 0-2 2v-15.5Z" /><path d="M4.5 19a2 2 0 0 0 2 2H19" /><path d="M8.5 8h7" /></Ico>;
export const IconLifeBuoy = (p: IconProps) => <Ico {...p}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="3.8" /><path d="M5.9 5.9l3.4 3.4M14.7 14.7l3.4 3.4M18.1 5.9l-3.4 3.4M9.3 14.7l-3.4 3.4" /></Ico>;
export const IconGear = (p: IconProps) => <Ico {...p}><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v2.6M12 18.6v2.6M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2.8 12h2.6M18.6 12h2.6M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" /></Ico>;
export const IconLock = (p: IconProps) => <Ico {...p}><rect x="5.5" y="10.5" width="13" height="9" rx="2.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /><path d="M12 14v2" /></Ico>;
export const IconStar = (p: IconProps) => <Ico {...p}><path d="M12 4.3l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4-3.9-3.8 5.4-.8L12 4.3Z" /></Ico>;
export const IconStarFilled = (p: IconProps) => (
  <svg width={p.size ?? 20} height={p.size ?? 20} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
    <path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8L12 3.6Z" />
  </svg>
);
export const IconClock = (p: IconProps) => <Ico {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></Ico>;
export const IconGithub = (p: IconProps) => (
  <svg width={p.size ?? 20} height={p.size ?? 20} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
    <path d="M12 2.2A9.8 9.8 0 0 0 2.2 12c0 4.3 2.8 8 6.7 9.3.5.1.7-.2.7-.5v-1.7c-2.7.6-3.3-1.3-3.3-1.3-.4-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.4 1.1 3 .8.1-.7.4-1.1.6-1.4-2.2-.2-4.5-1.1-4.5-4.9 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.7 1a9.4 9.4 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.8-2.3 4.7-4.5 4.9.4.3.7.9.7 1.9v2.8c0 .3.2.6.7.5A9.8 9.8 0 0 0 21.8 12 9.8 9.8 0 0 0 12 2.2Z" />
  </svg>
);
export const IconCheck = (p: IconProps) => <Ico {...p}><path d="M4.5 12.5l5 5 10-11" /></Ico>;
export const IconSend = (p: IconProps) => <Ico {...p}><path d="M21 3.5 10.5 13.5M21 3.5 14.5 21l-4-7.5L3 9.5 21 3.5Z" /></Ico>;
export const IconExternal = (p: IconProps) => <Ico {...p}><path d="M13.5 5H19v5.5" /><path d="M19 5l-8 8" /><path d="M17 13.5V18a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4.5" /></Ico>;
export const IconFilter = (p: IconProps) => <Ico {...p}><path d="M4 6h16M7 12h10M10 18h4" /></Ico>;
export const IconAlert = (p: IconProps) => <Ico {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 8v4.5M12 15.8v.2" /></Ico>;
export const IconWrench = (p: IconProps) => <Ico {...p}><path d="M14.5 6.5a4 4 0 0 1 5-4.9l-3 3 .9 2.9 2.9.9 3-3a4 4 0 0 1-4.9 5L8.5 20.5a2.1 2.1 0 0 1-3-3l9-11Z" /></Ico>;
export const IconZap = (p: IconProps) => <Ico {...p}><path d="M13 3 5.5 13.5H11L9.5 21 17 10.5h-5.5L13 3Z" /></Ico>;
export const IconDevices = (p: IconProps) => <Ico {...p}><rect x="2.5" y="5" width="13" height="10" rx="1.5" /><path d="M6.5 19h6" /><rect x="17.5" y="9" width="4.5" height="10" rx="1.2" /></Ico>;
export const IconHeart = (p: IconProps) => <Ico {...p}><path d="M12 20s-7.2-4.6-9-9.2C1.7 7.6 4 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.2 0 5.5 3.1 4.2 6.3-1.8 4.6-9 9.2-9 9.2Z" /></Ico>;

/* ---------- Logo ---------- */
export function FreeKitLogo({ size = 38 }: { size?: number }) {
  return (
    <svg className="fk-logo-mark" width={size} height={size} viewBox="0 0 44 44" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="fk-logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#047A51" />
          <stop offset="1" stopColor="#032D25" />
        </linearGradient>
        <linearGradient id="fk-logo-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F5C542" />
          <stop offset="1" stopColor="#D69C18" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="40" height="40" rx="12" fill="url(#fk-logo-g)" />
      <rect x="2" y="2" width="40" height="40" rx="12" fill="none" stroke="rgba(245,197,66,0.35)" strokeWidth="1.4" />
      <path d="M15 31V13h13.5" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" fill="none" />
      <path d="M15 22h10.5" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="31.5" cy="30" r="3.4" fill="url(#fk-logo-gold)" />
    </svg>
  );
}

/* ---------- Hero illustration: bulb + rocket + robot mascot ---------- */
export function HeroArt() {
  return (
    <svg viewBox="0 0 520 400" role="img" aria-label="FreeKit tools illustration" focusable="false">
      <defs>
        <linearGradient id="fkart-bulb" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE9A8" /><stop offset="0.55" stopColor="#F5C542" /><stop offset="1" stopColor="#D69C18" />
        </linearGradient>
        <linearGradient id="fkart-rocket" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#18B879" /><stop offset="1" stopColor="#047A51" />
        </linearGradient>
        <linearGradient id="fkart-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0E5E43" /><stop offset="1" stopColor="#07402f" />
        </linearGradient>
        <radialGradient id="fkart-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="rgba(245,197,66,0.28)" /><stop offset="1" stopColor="rgba(245,197,66,0)" />
        </radialGradient>
        <radialGradient id="fkart-glow2" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="rgba(24,184,121,0.3)" /><stop offset="1" stopColor="rgba(24,184,121,0)" />
        </radialGradient>
      </defs>

      {/* ambient glows */}
      <circle cx="130" cy="120" r="110" fill="url(#fkart-glow)" className="fk-pulse" />
      <circle cx="400" cy="270" r="130" fill="url(#fkart-glow2)" />

      {/* digital lines */}
      <g stroke="rgba(24,184,121,0.35)" strokeWidth="2" fill="none" strokeLinecap="round">
        <path d="M40 330 C 120 300, 200 340, 280 318 S 440 300, 496 316" />
        <path d="M60 352 C 140 326, 210 356, 300 338 S 450 322, 500 338" opacity="0.55" />
        <path d="M380 60 h56 M408 44 v32" opacity="0.7" />
        <path d="M64 210 h34 M81 193 v34" opacity="0.6" />
      </g>
      <g fill="#F5C542" opacity="0.8">
        <circle cx="330" cy="86" r="3.4" /><circle cx="470" cy="150" r="3" /><circle cx="96" cy="268" r="3" />
        <circle cx="416" cy="52" r="2.4" /><circle cx="255" cy="52" r="2.6" />
      </g>

      {/* lightbulb */}
      <g className="fk-float">
        <path d="M96 150 a34 34 0 0 1 68 0 c0 14-8 22-14 30 -4 6-4 12-4 16 h-32 c0-4 0-10-4-16 -6-8-14-16-14-30Z" fill="url(#fkart-bulb)" opacity="0.95" />
        <rect x="106" y="200" width="44" height="10" rx="5" fill="#032D25" stroke="rgba(245,197,66,0.5)" strokeWidth="1.6" />
        <rect x="112" y="214" width="32" height="9" rx="4.5" fill="#0A3A2E" />
        <g stroke="#F5C542" strokeWidth="3" strokeLinecap="round" opacity="0.9">
          <path d="M130 84 v-18 M172 106 l14-12 M88 106 l-14-12 M186 138 l18 4 M74 138 l-18 4" className="fk-pulse" />
        </g>
        <path d="M116 148 a16 16 0 0 1 22-14" stroke="rgba(255,255,255,0.75)" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      </g>

      {/* rocket */}
      <g className="fk-float-delay" transform="rotate(38 418 150)">
        <ellipse cx="418" cy="196" rx="14" ry="7" fill="rgba(24,184,121,0.35)" />
        <path d="M418 78 c16 18 24 44 24 66 0 16-6 30-12 40 h-24 c-6-10-12-24-12-40 0-22 8-48 24-66Z" fill="url(#fkart-rocket)" />
        <circle cx="418" cy="140" r="11" fill="#032D25" stroke="#F5C542" strokeWidth="3" />
        <path d="M394 148 c-10 8-14 20-14 34 l18-8Z M442 148 c10 8 14 20 14 34 l-18-8Z" fill="#0A5A40" />
        <path d="M408 186 c2 10 4 16 10 24 6-8 8-14 10-24Z" fill="#F5C542" className="fk-pulse" />
      </g>

      {/* robot mascot */}
      <g className="fk-float">
        <ellipse cx="262" cy="352" rx="92" ry="14" fill="rgba(3,45,37,0.5)" />
        {/* antenna */}
        <line x1="262" y1="176" x2="262" y2="156" stroke="#8ADBB8" strokeWidth="4" strokeLinecap="round" />
        <circle cx="262" cy="148" r="9" fill="#F5C542" className="fk-pulse" />
        {/* head */}
        <rect x="208" y="176" width="108" height="88" rx="24" fill="url(#fkart-body)" stroke="rgba(138,219,184,0.5)" strokeWidth="2.5" />
        <rect x="222" y="192" width="80" height="56" rx="16" fill="#032D25" />
        {/* face */}
        <circle cx="246" cy="216" r="7" fill="#8ADBB8" />
        <circle cx="278" cy="216" r="7" fill="#8ADBB8" />
        <circle cx="248" cy="214" r="2.4" fill="#032D25" />
        <circle cx="280" cy="214" r="2.4" fill="#032D25" />
        <path d="M250 232 q12 10 24 0" stroke="#F5C542" strokeWidth="3.4" fill="none" strokeLinecap="round" />
        {/* ears */}
        <rect x="196" y="206" width="12" height="26" rx="6" fill="#0A5A40" />
        <rect x="316" y="206" width="12" height="26" rx="6" fill="#0A5A40" />
        {/* body */}
        <rect x="228" y="266" width="68" height="62" rx="18" fill="url(#fkart-body)" stroke="rgba(138,219,184,0.45)" strokeWidth="2.5" />
        <rect x="244" y="282" width="36" height="26" rx="8" fill="#032D25" />
        <path d="M252 295 h20 M252 301 h14" stroke="#18B879" strokeWidth="3" strokeLinecap="round" />
        {/* chest badge */}
        <circle cx="262" cy="322" r="6.5" fill="#F5C542" />
        {/* arms */}
        <g stroke="#0A5A40" strokeWidth="10" strokeLinecap="round">
          <path d="M228 286 q-20 6 -26 24" />
          <path d="M296 286 q22 4 30 -14" />
        </g>
        <circle cx="200" cy="312" r="8" fill="#F5C542" />
        <circle cx="326" cy="271" r="8" fill="#18B879" />
        {/* legs */}
        <g stroke="#0A5A40" strokeWidth="10" strokeLinecap="round">
          <path d="M246 328 v14" /><path d="M278 328 v14" />
        </g>
        <rect x="236" y="340" width="20" height="9" rx="4.5" fill="#032D25" />
        <rect x="268" y="340" width="20" height="9" rx="4.5" fill="#032D25" />
      </g>
    </svg>
  );
}

/** Small wave divider used at the hero bottom edge. */
export function HeroWave() {
  return (
    <svg className="fk-hero-wave" viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M0 30 C 150 0, 300 60, 450 30 S 750 0, 900 30 S 1100 55, 1200 30" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.6" />
      <path d="M0 44 C 150 14, 300 74, 450 44 S 750 14, 900 44 S 1100 69, 1200 44" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.35" />
    </svg>
  );
}
