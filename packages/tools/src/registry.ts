// NexaOS Tools module — first-party tool registry (server-safe data only).
// Client implementations live in apps/web/app/tools-modules/*.client.tsx.

export type ToolCategory = "image" | "pdf" | "text" | "calc" | "seo";

export type ToolDef = {
  slug: string;
  category: ToolCategory;
  glyph: string;
  name: { fa: string; en: string };
  description: { fa: string; en: string };
};

export const TOOL_CATEGORIES: ReadonlyArray<{ key: ToolCategory; label: { fa: string; en: string } }> = Object.freeze([
  { key: "image", label: { fa: "تصویر", en: "Image" } },
  { key: "pdf", label: { fa: "PDF", en: "PDF" } },
  { key: "text", label: { fa: "متن", en: "Text" } },
  { key: "calc", label: { fa: "محاسبه", en: "Calculators" } },
  { key: "seo", label: { fa: "سئو و رنگ", en: "SEO & Color" } },
]);

const T = TOOL_CATEGORIES;

export const TOOL_REGISTRY: readonly ToolDef[] = Object.freeze([
  // Image
  { slug: "image-compressor", category: T[0].key, glyph: "▩", name: { fa: "فشرده‌سازی تصویر", en: "Image Compressor" }, description: { fa: "کاهش حجم تصویر با کنترل کیفیت و خروجی WebP یا JPEG، کاملاً داخل مرورگر.", en: "Shrink image size with a quality slider and WebP/JPEG output, fully in the browser." } },
  { slug: "image-converter", category: T[0].key, glyph: "⇄", name: { fa: "تبدیل فرمت تصویر", en: "Image Converter" }, description: { fa: "تبدیل گروهی تصاویر بین WebP، PNG و JPEG بدون آپلود.", en: "Batch-convert images between WebP, PNG and JPEG without uploads." } },
  { slug: "image-resizer", category: T[0].key, glyph: "⤢", name: { fa: "تغییر اندازه تصویر", en: "Image Resizer" }, description: { fa: "تغییر ابعاد با حفظ نسبت یا ابعاد دلخواه و خروجی PNG.", en: "Resize with aspect-ratio lock or custom dimensions, PNG output." } },
  { slug: "image-to-base64", category: T[0].key, glyph: "⌗", name: { fa: "تصویر به Base64", en: "Image to Base64" }, description: { fa: "دریافت Data URI و Base64 خام تصویر برای استفاده مستقیم در کد.", en: "Get a data URI and raw Base64 of an image for direct use in code." } },
  // PDF
  { slug: "merge-pdf", category: T[1].key, glyph: "⊞", name: { fa: "ادغام PDF", en: "Merge PDF" }, description: { fa: "ترکیب چند فایل PDF با ترتیب دلخواه در یک فایل.", en: "Combine multiple PDF files in any order into one." } },
  { slug: "split-pdf", category: T[1].key, glyph: "✂", name: { fa: "جداکردن صفحات PDF", en: "Split PDF" }, description: { fa: "استخراج محدوده صفحات مثل ۱-۳ و ۵ به یک PDF جدید.", en: "Extract a page range such as 1-3, 5 into a new PDF." } },
  { slug: "images-to-pdf", category: T[1].key, glyph: "▦", name: { fa: "تصاویر به PDF", en: "Images to PDF" }, description: { fa: "تبدیل تصاویر PNG و JPEG به یک PDF با اندازه برابر هر تصویر.", en: "Turn PNG/JPEG images into a PDF sized to each image." } },
  // Text
  { slug: "word-counter", category: T[2].key, glyph: "#", name: { fa: "شمارش کلمات", en: "Word Counter" }, description: { fa: "شمارش کلمه، نویسه، جمله، پاراگراف و زمان مطالعه به‌صورت زنده.", en: "Live count of words, characters, sentences, paragraphs and reading time." } },
  { slug: "case-converter", category: T[2].key, glyph: "Aa", name: { fa: "تبدیل حالت حروف", en: "Case Converter" }, description: { fa: "تبدیل متن به UPPER، camelCase، snake_case و ۵ حالت دیگر.", en: "Convert text to UPPER, camelCase, snake_case and five more cases." } },
  { slug: "slug-generator", category: T[2].key, glyph: "⌁", name: { fa: "ساخت Slug", en: "Slug Generator" }, description: { fa: "ساخت شناسه تمیز و URL-safe از هر متنی.", en: "Create a clean, URL-safe slug from any text." } },
  { slug: "duplicate-line-remover", category: T[2].key, glyph: "⌫", name: { fa: "حذف خطوط تکراری", en: "Duplicate Line Remover" }, description: { fa: "حذف خطوط تکراری با گزینه‌های نادیده‌گرفتن بزرگی حروف و trim.", en: "Remove duplicate lines with case-insensitivity and trim options." } },
  // Calculators
  { slug: "percentage-calculator", category: T[3].key, glyph: "%", name: { fa: "محاسبه درصد", en: "Percentage Calculator" }, description: { fa: "سه حالت: درصد از عدد، درصد نسبی و درصد تغییرات.", en: "Three modes: percent of a number, relative share and percent change." } },
  { slug: "compound-interest-calculator", category: T[3].key, glyph: "↗", name: { fa: "سود مرکب", en: "Compound Interest" }, description: { fa: "محاسبه رشد سرمایه با آورده ماهانه و دوره‌های مرکب‌سازی، همراه جدول سالانه.", en: "Project growth with monthly contributions and compounding periods, with a yearly table." } },
  { slug: "bmi-calculator", category: T[3].key, glyph: "⚖", name: { fa: "محاسبه BMI", en: "BMI Calculator" }, description: { fa: "محاسبه شاخص توده بدنی در دو سیستم متریک و ایمپریال.", en: "Body mass index in both metric and imperial units." } },
  { slug: "unit-converter", category: T[3].key, glyph: "⇌", name: { fa: "تبدیل واحدها", en: "Unit Converter" }, description: { fa: "تبدیل طول، وزن و دما بین واحدهای رایج جهانی.", en: "Convert length, weight and temperature between common units." } },
  // SEO & Color
  { slug: "meta-tag-generator", category: T[4].key, glyph: "⌖", name: { fa: "سازنده متاتگ", en: "Meta Tag Generator" }, description: { fa: "تولید آماده تگ‌های Open Graph و Twitter Card برای صفحات.", en: "Generate ready-to-paste Open Graph and Twitter Card tags." } },
  { slug: "color-converter", category: T[4].key, glyph: "◍", name: { fa: "تبدیل رنگ", en: "Color Converter" }, description: { fa: "تبدیل دوطرفه HEX، RGB و HSL با پیش‌نمایش رنگ.", en: "Two-way HEX, RGB and HSL conversion with a live preview." } },
  { slug: "palette-generator", category: T[4].key, glyph: "◕", name: { fa: "ساخت پالت رنگ", en: "Palette Generator" }, description: { fa: "پالت‌های هماهنگ Analogous، Complementary، Triadic و Monochrome.", en: "Harmonious Analogous, Complementary, Triadic and Monochrome palettes." } },
  { slug: "og-preview", category: T[4].key, glyph: "◉", name: { fa: "پیش‌نمایش OG", en: "OG Preview" }, description: { fa: "پیش‌نمایش نمایش لینک در گوگل و شبکه‌های اجتماعی.", en: "Preview how a link renders on Google and social cards." } },
]);

export function findTool(slug: string): ToolDef | null {
  return TOOL_REGISTRY.find((tool) => tool.slug === slug) ?? null;
}

export function isToolSlug(slug: string): boolean {
  return TOOL_REGISTRY.some((tool) => tool.slug === slug);
}

export function categoryLabel(category: ToolCategory, locale: "fa-IR" | "en-US"): string {
  const found = TOOL_CATEGORIES.find((item) => item.key === category);
  return (locale === "en-US" ? found?.label.en : found?.label.fa) ?? category;
}
