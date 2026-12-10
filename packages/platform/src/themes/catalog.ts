export interface ThemeDefinition {
  id: string;
  name: string;
  version: string;
  description: string;
  appearance: "light" | "dark";
  preview: string;
}

export const THEME_CATALOG: readonly ThemeDefinition[] = Object.freeze([
  { id: "nexa-default", name: "Nexa Standard", version: "1.2.0", description: "قالب متعادل برای وب‌سایت شرکتی، خدماتی و محتوایی.", appearance: "light", preview: "default" },
  { id: "nexa-studio", name: "Nexa Studio", version: "1.2.0", description: "چیدمان مینیمال و گرم برای برندها، نمونه‌کار و صفحات معرفی.", appearance: "light", preview: "studio" },
  { id: "nexa-midnight", name: "Nexa Midnight", version: "1.2.0", description: "ظاهر تیره برای محصولات دیجیتال و وب‌سایت‌های مدرن.", appearance: "dark", preview: "midnight" },
]);

export function findTheme(id: string): ThemeDefinition | null {
  return THEME_CATALOG.find((theme) => theme.id === id) ?? null;
}

export function normalizeThemeId(value: unknown): string {
  return typeof value === "string" && findTheme(value) ? value : "nexa-default";
}
