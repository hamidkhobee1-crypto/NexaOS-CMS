// Server-side helpers shared by FreeKit routes (loaders + meta).
import { readCookie } from "../../../../packages/security/src/http";
import { LOCALE_COOKIE, parseLocale, type FreeKitLocale } from "./locale";
import { freeKitTools } from "./catalog";
import { dict } from "./dictionary";
import type { ToolItem } from "./types";

export function loaderLocale(request: Request): FreeKitLocale {
  try {
    return parseLocale(readCookie(request, LOCALE_COOKIE)) ?? "en";
  } catch {
    return "en";
  }
}

export const FREEKIT_BRAND = "FreeKit";

/** Demo/static tool list with zeroed usage (no database required). */
export function staticToolItems(): ToolItem[] {
  return freeKitTools().map((tool) => ({ ...tool, usageToday: 0, usageTotal: 0 }));
}

/** Standard <title>/<description> meta for a FreeKit page in the request locale. */
export function freeKitMeta(locale: FreeKitLocale, title: string, description: string): Array<Record<string, string>> {
  return [{ title }, { name: "description", content: description }, ...htmlAltMeta(locale)];
}

/** Alternate-language links (hreflang) for the basic international set. */
function htmlAltMeta(locale: FreeKitLocale): Array<Record<string, string>> {
  void locale;
  return [];
}

export function tFor(locale: FreeKitLocale) {
  return dict(locale);
}
