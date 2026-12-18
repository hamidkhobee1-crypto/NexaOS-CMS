export interface MarketplaceItem {
  id: string; name: string; version: string; description: string;
  category: "design" | "media" | "commerce" | "search" | "utilities";
  packageType: "first-party"; permissions: string[]; capabilities: string[];
}
export const MARKETPLACE_CATALOG: readonly MarketplaceItem[] = Object.freeze([
  { id: "nexa.page-builder", name: "Nexa Page Builder", version: "1.2.0", description: "ساخت صفحات با بلوک‌های امن، پیش‌نمایش و ترتیب قابل مدیریت.", category: "design", packageType: "first-party", permissions: ["content.read", "content.write"], capabilities: ["page-builder", "blocks"] },
  { id: "nexa.media-library", name: "Nexa Media Library", version: "1.2.0", description: "کتابخانه رسانه، آپلود تصویر، فضای خصوصی و عمومی و مدیریت فایل‌ها.", category: "media", packageType: "first-party", permissions: ["media.read", "media.write"], capabilities: ["media", "turso"] },
  { id: "nexa.commerce", name: "Nexa Commerce", version: "1.2.0", description: "کاتالوگ محصول، موجودی، سفارش و تأیید پرداخت دستی.", category: "commerce", packageType: "first-party", permissions: ["products.manage", "orders.manage"], capabilities: ["products", "orders", "inventory"] },
  { id: "nexa.seo", name: "Nexa SEO", version: "1.2.0", description: "عنوان و توضیحات موتور جستجو، canonical و کنترل index صفحات.", category: "search", packageType: "first-party", permissions: ["content.read", "content.write"], capabilities: ["meta", "canonical", "robots"] },
  { id: "nexa.tools", name: "Nexa Tools", version: "1.2.0", description: "۱۹ ابزار آنلاین رایگان (تصویر، PDF، متن، محاسبه و سئو) که کاملاً داخل مرورگر اجرا می‌شوند؛ فعال‌سازی هر ابزار به‌تفکیک سایت.", category: "utilities", packageType: "first-party", permissions: ["tools.manage"], capabilities: ["tools", "client-side"] },
]);
export function findMarketplaceItem(id: string): MarketplaceItem | null { return MARKETPLACE_CATALOG.find((item) => item.id === id) ?? null; }
