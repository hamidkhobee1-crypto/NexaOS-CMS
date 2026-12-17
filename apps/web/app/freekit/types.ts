// Shared FreeKit view types — serializable between loader and components.
import type { FreeKitLocaleKey } from "./dictionary";

export interface ToolItem {
  slug: string;
  glyph: string;
  category: string;
  name: Record<FreeKitLocaleKey, string>;
  desc: Record<FreeKitLocaleKey, string>;
  usageToday: number;
  usageTotal: number;
}

export interface CategoryItem {
  key: string;
  count: number;
}
