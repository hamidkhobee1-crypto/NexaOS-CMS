// FreeKit locale + theme primitives — safe on both server and client.
export type FreeKitLocale = "en" | "fa" | "ar" | "es";
export type FreeKitTheme = "light" | "dark";

export const FREEKIT_LOCALES: readonly FreeKitLocale[] = Object.freeze(["en", "fa", "ar", "es"]);

export const LOCALE_META: Record<FreeKitLocale, { label: string; dir: "ltr" | "rtl"; htmlLang: string; short: string }> = {
  en: { label: "English", dir: "ltr", htmlLang: "en", short: "EN" },
  fa: { label: "فارسی", dir: "rtl", htmlLang: "fa", short: "FA" },
  ar: { label: "العربية", dir: "rtl", htmlLang: "ar", short: "AR" },
  es: { label: "Español", dir: "ltr", htmlLang: "es", short: "ES" },
};

export const LOCALE_COOKIE = "fk_locale";
export const THEME_COOKIE = "fk_theme";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function parseLocale(value: string | null | undefined): FreeKitLocale | null {
  return value === "en" || value === "fa" || value === "ar" || value === "es" ? value : null;
}

export function parseTheme(value: string | null | undefined): FreeKitTheme | null {
  return value === "light" || value === "dark" ? value : null;
}

export function serializeCookie(name: string, value: string): string {
  return `${name}=${value}; Path=/; Max-Age=${COOKIE_MAX_AGE}; SameSite=Lax`;
}

/** Client-side persistence: keep cookie (for SSR) and localStorage (fast path) in sync. */
export function persistLocale(locale: FreeKitLocale): void {
  if (typeof document !== "undefined") document.cookie = serializeCookie(LOCALE_COOKIE, locale);
  if (typeof localStorage !== "undefined") {
    try { localStorage.setItem(LOCALE_COOKIE, locale); } catch { /* storage unavailable */ }
  }
}

export function persistTheme(theme: FreeKitTheme): void {
  if (typeof document !== "undefined") document.cookie = serializeCookie(THEME_COOKIE, theme);
  if (typeof localStorage !== "undefined") {
    try { localStorage.setItem(THEME_COOKIE, theme); } catch { /* storage unavailable */ }
  }
  if (typeof document !== "undefined") {
    if (theme === "dark") document.documentElement.setAttribute("data-fk-theme", "dark");
    else document.documentElement.removeAttribute("data-fk-theme");
  }
}

export function readStoredLocale(): FreeKitLocale | null {
  if (typeof localStorage === "undefined") return null;
  try { return parseLocale(localStorage.getItem(LOCALE_COOKIE)); } catch { return null; }
}

export function readStoredTheme(): FreeKitTheme | null {
  if (typeof localStorage === "undefined") return null;
  try { return parseTheme(localStorage.getItem(THEME_COOKIE)); } catch { return null; }
}
