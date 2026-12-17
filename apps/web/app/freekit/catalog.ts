// FreeKit tool catalog — maps the first-party NexaOS tool registry onto the
// FreeKit category system, with four-locale names and descriptions.
// Server-safe data only (no React imports).
import { TOOL_REGISTRY, type ToolDef } from "../../../../packages/tools/src/registry";
import type { FreeKitLocaleKey } from "./dictionary";

export type FreeKitCategoryKey =
  | "text" | "image" | "pdf" | "developer" | "qr"
  | "calc" | "security" | "design" | "datetime" | "utilities";

/** Display order for category strips. Categories without tools are hidden in the UI. */
export const FREEKIT_CATEGORY_ORDER: readonly FreeKitCategoryKey[] = Object.freeze([
  "text", "image", "pdf", "calc", "design", "developer", "qr", "security", "datetime", "utilities",
]);

/** Maps every registry slug onto a FreeKit category. */
export const TOOL_CATEGORY_MAP: Readonly<Record<string, FreeKitCategoryKey>> = Object.freeze({
  "word-counter": "text",
  "case-converter": "text",
  "duplicate-line-remover": "text",
  "image-compressor": "image",
  "image-converter": "image",
  "image-resizer": "image",
  "image-to-base64": "image",
  "merge-pdf": "pdf",
  "split-pdf": "pdf",
  "images-to-pdf": "pdf",
  "slug-generator": "developer",
  "meta-tag-generator": "developer",
  "og-preview": "developer",
  "percentage-calculator": "calc",
  "compound-interest-calculator": "calc",
  "bmi-calculator": "calc",
  "unit-converter": "calc",
  "color-converter": "design",
  "palette-generator": "design",
});

export interface ToolCopy {
  name: Record<FreeKitLocaleKey, string>;
  desc: Record<FreeKitLocaleKey, string>;
}

/** Four-locale copy per tool slug. EN/FA follow the established FreeKit wording. */
export const TOOL_COPY: Readonly<Record<string, ToolCopy>> = Object.freeze({
  "image-compressor": {
    name: { en: "Image Compressor", fa: "فشرده‌سازی تصویر", ar: "ضاغط الصور", es: "Compresor de imágenes" },
    desc: {
      en: "Shrink JPG, PNG and WebP files with a quality slider — instantly, in your browser.",
      fa: "کاهش حجم تصاویر JPG، PNG و WebP با تنظیم کیفیت — فوری و داخل مرورگر.",
      ar: "قلّص ملفات JPG و PNG و WebP بمِزلاج الجودة — فورًا داخل متصفحك.",
      es: "Reduce archivos JPG, PNG y WebP con un control de calidad — al instante, en tu navegador.",
    },
  },
  "image-converter": {
    name: { en: "Image Converter", fa: "تبدیل فرمت تصویر", ar: "محول صيغ الصور", es: "Conversor de imágenes" },
    desc: {
      en: "Convert images between PNG, JPG and WebP in one click — batch friendly.",
      fa: "تبدیل گروهی تصاویر بین PNG، JPG و WebP در یک کلیک.",
      ar: "حوّل الصور بين PNG و JPG و WebP بنقرة واحدة — يدعم التحويل الجماعي.",
      es: "Convierte imágenes entre PNG, JPG y WebP en un clic — admite lotes.",
    },
  },
  "image-resizer": {
    name: { en: "Image Resizer", fa: "تغییر اندازه تصویر", ar: "مغيّر مقاس الصور", es: "Redimensionador de imágenes" },
    desc: {
      en: "Resize images to exact dimensions while keeping the aspect ratio.",
      fa: "تغییر ابعاد تصویر به اندازه دلخواه با حفظ نسبت ابعاد.",
      ar: "غيّر مقاس الصور إلى أبعاد محددة مع الحفاظ على نسبة الأبعاد.",
      es: "Cambia imágenes a dimensiones exactas manteniendo la proporción.",
    },
  },
  "image-to-base64": {
    name: { en: "Image to Base64", fa: "تصویر به Base64", ar: "صورة إلى Base64", es: "Imagen a Base64" },
    desc: {
      en: "Encode any image into a Base64 data URI for CSS, HTML or JSON.",
      fa: "دریافت Data URI و Base64 تصویر برای استفاده مستقیم در CSS و HTML.",
      ar: "حوّل أي صورة إلى Base64 Data URI لاستخدامها في CSS و HTML و JSON.",
      es: "Codifica cualquier imagen en un Data URI Base64 para CSS, HTML o JSON.",
    },
  },
  "merge-pdf": {
    name: { en: "Merge PDF", fa: "ادغام PDF", ar: "دمج PDF", es: "Combinar PDF" },
    desc: {
      en: "Combine multiple PDF files into one document, in any order.",
      fa: "ترکیب چند فایل PDF با ترتیب دلخواه در یک فایل واحد.",
      ar: "ادمج عدة ملفات PDF في مستند واحد وبأي ترتيب.",
      es: "Combina varios archivos PDF en un documento, en cualquier orden.",
    },
  },
  "split-pdf": {
    name: { en: "Split PDF", fa: "جداکردن صفحات PDF", ar: "تقسيم PDF", es: "Dividir PDF" },
    desc: {
      en: "Extract specific pages or ranges from a PDF into a new file.",
      fa: "استخراج صفحات یا بازه‌های مشخص از یک PDF به فایل جدید.",
      ar: "استخرج صفحات أو نطاقات محددة من ملف PDF إلى ملف جديد.",
      es: "Extrae páginas o rangos específicos de un PDF a un archivo nuevo.",
    },
  },
  "images-to-pdf": {
    name: { en: "Images to PDF", fa: "تصاویر به PDF", ar: "صور إلى PDF", es: "Imágenes a PDF" },
    desc: {
      en: "Turn JPG or PNG images into a single PDF document.",
      fa: "تبدیل تصاویر JPG و PNG به یک سند PDF با اندازه هر تصویر.",
      ar: "حوّل صور JPG أو PNG إلى مستند PDF واحد.",
      es: "Convierte imágenes JPG o PNG en un documento PDF único.",
    },
  },
  "word-counter": {
    name: { en: "Word Counter", fa: "شمارش کلمات", ar: "عدّاد الكلمات", es: "Contador de palabras" },
    desc: {
      en: "Count words, characters, sentences and reading time in real time.",
      fa: "شمارش زنده کلمه، نویسه، جمله، پاراگراف و زمان مطالعه.",
      ar: "عدّ الكلمات والأحرف والجمل ووقت القراءة في الوقت الفعلي.",
      es: "Cuenta palabras, caracteres, oraciones y tiempo de lectura en tiempo real.",
    },
  },
  "case-converter": {
    name: { en: "Case Converter", fa: "تبدیل حالت حروف", ar: "محوّل حالة الأحرف", es: "Conversor de mayúsculas" },
    desc: {
      en: "Switch text between UPPER, lower, Title, camelCase, snake_case and more.",
      fa: "تبدیل متن به UPPER، camelCase، snake_case و حالت‌های دیگر با یک کلیک.",
      ar: "حوّل النص بين UPPER و lower و Title و camelCase و snake_case والمزيد.",
      es: "Cambia el texto entre MAYÚSCULAS, minúsculas, Título, camelCase, snake_case y más.",
    },
  },
  "slug-generator": {
    name: { en: "Slug Generator", fa: "ساخت Slug", ar: "مولّد المعرّفات", es: "Generador de slugs" },
    desc: {
      en: "Create clean, SEO-friendly URL slugs from any text.",
      fa: "ساخت شناسه تمیز و مناسب سئو از هر متنی.",
      ar: "أنشئ معرّفات روابط نظيفة ومناسبة لتحسين محركات البحث من أي نص.",
      es: "Crea slugs limpios y SEO-friendly a partir de cualquier texto.",
    },
  },
  "duplicate-line-remover": {
    name: { en: "Duplicate Line Remover", fa: "حذف خطوط تکراری", ar: "إزالة الأسطر المكررة", es: "Eliminador de líneas duplicadas" },
    desc: {
      en: "Delete repeated lines and tidy up messy lists instantly.",
      fa: "حذف خطوط تکراری و مرتب‌سازی لیست‌های شلوغ در لحظه.",
      ar: "احذف الأسطر المكررة ورتّب القوائم الفوضوية فورًا.",
      es: "Elimina líneas repetidas y ordena listas desordenadas al instante.",
    },
  },
  "percentage-calculator": {
    name: { en: "Percentage Calculator", fa: "محاسبه درصد", ar: "حاسبة النسبة المئوية", es: "Calculadora de porcentajes" },
    desc: {
      en: "Percent of a number, ratios and percentage change in one place.",
      fa: "سه حالت رایج: درصد از عدد، نسبت درصدی و درصد تغییرات.",
      ar: "نسبة مئوية من عدد ونسب ومعدل التغير في مكان واحد.",
      es: "Porcentaje de un número, proporciones y cambio porcentual en un solo lugar.",
    },
  },
  "compound-interest-calculator": {
    name: { en: "Compound Interest", fa: "سود مرکب", ar: "حاسبة الفائدة المركبة", es: "Interés compuesto" },
    desc: {
      en: "Project savings growth with monthly contributions, year by year.",
      fa: "محاسبه رشد سرمایه با آورده ماهانه و جدول رشد سالانه.",
      ar: "احسب نمو المدخرات بأسهم شهرية، سنة بسنة.",
      es: "Proyecta el crecimiento del ahorro con aportaciones mensuales, año a año.",
    },
  },
  "bmi-calculator": {
    name: { en: "BMI Calculator", fa: "محاسبه BMI", ar: "حاسبة كتلة الجسم", es: "Calculadora de IMC" },
    desc: {
      en: "Body Mass Index in metric or imperial units, with WHO categories.",
      fa: "محاسبه شاخص توده بدنی در واحدهای متریک و ایمپریال.",
      ar: "مؤشر كتلة الجسم بالوحدات المترية أو الإمبراطورية مع تصنيفات WHO.",
      es: "Índice de masa corporal en unidades métricas o imperiales, con categorías OMS.",
    },
  },
  "unit-converter": {
    name: { en: "Unit Converter", fa: "تبدیل واحدها", ar: "محوّل الوحدات", es: "Conversor de unidades" },
    desc: {
      en: "Convert length, weight and temperature between common units.",
      fa: "تبدیل طول، وزن و دما بین واحدهای رایج جهانی.",
      ar: "حوّل الطول والوزن ودرجة الحرارة بين الوحدات الشائعة.",
      es: "Convierte longitud, peso y temperatura entre unidades comunes.",
    },
  },
  "meta-tag-generator": {
    name: { en: "Meta Tag Generator", fa: "سازنده متاتگ", ar: "مولّد وسوم الميتا", es: "Generador de metaetiquetas" },
    desc: {
      en: "Generate ready-to-paste Open Graph, Twitter Card and SEO tags.",
      fa: "تولید تگ‌های Open Graph و Twitter Card آماده درج در صفحه.",
      ar: "أنشئ وسوم Open Graph و Twitter Card و SEO جاهزة للصق.",
      es: "Genera etiquetas Open Graph, Twitter Card y SEO listas para pegar.",
    },
  },
  "color-converter": {
    name: { en: "Color Converter", fa: "تبدیل رنگ", ar: "محوّل الألوان", es: "Conversor de colores" },
    desc: {
      en: "Two-way HEX, RGB and HSL conversion with a live preview.",
      fa: "تبدیل دوطرفه HEX، RGB و HSL با پیش‌نمایش زنده رنگ.",
      ar: "تحويل ثنائي الاتجاه بين HEX و RGB و HSL مع معاينة حية.",
      es: "Conversión bidireccional HEX, RGB y HSL con vista previa en vivo.",
    },
  },
  "palette-generator": {
    name: { en: "Palette Generator", fa: "ساخت پالت رنگ", ar: "مولّد لوحات الألوان", es: "Generador de paletas" },
    desc: {
      en: "Harmonious Analogous, Complementary, Triadic and Monochrome palettes.",
      fa: "پالت‌های هماهنگ آنالوگ، مکمل، سه‌گانه و تک‌رنگ با یک کلیک.",
      ar: "لوحات ألوان متناسقة: المتجاورة والمكملة والثلاثية والأحادية.",
      es: "Paletas armoniosas Análogas, Complementarias, Tríadas y Monocromáticas.",
    },
  },
  "og-preview": {
    name: { en: "OG Preview", fa: "پیش‌نمایش OG", ar: "معاينة OG", es: "Vista previa OG" },
    desc: {
      en: "Preview how a link renders on Google results and social cards.",
      fa: "پیش‌نمایش نمایش لینک در نتایج گوگل و کارت‌های شبکه‌های اجتماعی.",
      ar: "عاين كيفية ظهور الرابط في نتائج Google وبطاقات التواصل الاجتماعي.",
      es: "Previsualiza cómo se ve un enlace en Google y en tarjetas sociales.",
    },
  },
});

export interface FreeKitTool {
  slug: string;
  glyph: string;
  registryCategory: ToolDef["category"];
  category: FreeKitCategoryKey;
  name: Record<FreeKitLocaleKey, string>;
  desc: Record<FreeKitLocaleKey, string>;
}

/** Registry fallback widened to four locales (TOOL_COPY covers every slug; this is a safety net). */
function registryCopy(tool: ToolDef): ToolCopy {
  return {
    name: { en: tool.name.en, fa: tool.name.fa, ar: tool.name.en, es: tool.name.en },
    desc: { en: tool.description.en, fa: tool.description.fa, ar: tool.description.en, es: tool.description.en },
  };
}

/** All registry tools enriched with the FreeKit category + four-locale copy. */
export function freeKitTools(): FreeKitTool[] {
  return TOOL_REGISTRY.map((tool) => {
    const copy = TOOL_COPY[tool.slug] ?? registryCopy(tool);
    return {
      slug: tool.slug,
      glyph: tool.glyph,
      registryCategory: tool.category,
      category: TOOL_CATEGORY_MAP[tool.slug] ?? "utilities",
      name: copy.name,
      desc: copy.desc,
    };
  });
}

export function toolsForCategory(key: FreeKitCategoryKey): FreeKitTool[] {
  return freeKitTools().filter((tool) => tool.category === key);
}

export function categoriesWithTools(): FreeKitCategoryKey[] {
  return FREEKIT_CATEGORY_ORDER.filter((key) => toolsForCategory(key).length > 0);
}

/** Server-side mapper: registry + site state + usage → serializable ToolItem list. */
export function toolItemsForState(
  tools: ToolDef[],
  usage: Map<string, { today: number; total: number }>,
): import("./types").ToolItem[] {
  return tools.map((tool) => {
    const copy = TOOL_COPY[tool.slug] ?? registryCopy(tool);
    return {
      slug: tool.slug,
      glyph: tool.glyph,
      category: TOOL_CATEGORY_MAP[tool.slug] ?? "utilities",
      name: copy.name,
      desc: copy.desc,
      usageToday: usage.get(tool.slug)?.today ?? 0,
      usageTotal: usage.get(tool.slug)?.total ?? 0,
    };
  });
}
