import type { ExtensionBlockSchema } from "../extensions/block-schema";

export type BuiltinPageBlockType = "hero" | "heading" | "paragraph" | "button" | "image" | "columns" | "quote" | "divider" | "spacer" | "list" | "card" | "cta" | "testimonial";
export type PageBlockType = BuiltinPageBlockType | `ext:${string}:${string}`;
export interface PageBlock { id: string; type: PageBlockType; props: Record<string, string | number | null>; }
export interface PageDocument { schemaVersion: 1; blocks: PageBlock[]; }
const BLOCK_TYPES = new Set<BuiltinPageBlockType>(["hero", "heading", "paragraph", "button", "image", "columns", "quote", "divider", "spacer", "list", "card", "cta", "testimonial"]);

export function defaultPageDocument(): PageDocument { return { schemaVersion: 1, blocks: [] }; }
export function safeHref(input: string): string | null {
  const value = input.trim();
  if (!value || value.length > 500 || /[\\\u0000-\u001f\u007f]/.test(value)) return null;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try { const url = new URL(value); if (url.protocol === "https:" && !url.username && !url.password) return url.toString(); }
  catch { /* invalid URL */ }
  return null;
}

function validateExtensionProps(type: string, props: Record<string, unknown>, schemas: ExtensionBlockSchema[]): Record<string, string | number | null> {
  const schema = schemas.find((item) => item.type === type);
  if (!schema) {
    if (!/^ext:[a-z][a-z0-9-]{2,63}:[a-z][a-z0-9-]{0,47}$/.test(type)) throw new Error("نوع بلوک ناشناخته است.");
    const entries = Object.entries(props);
    if (entries.length > 8) throw new Error("تعداد تنظیمات بلوک افزونه بیش از حد مجاز است.");
    const output: Record<string, string | number | null> = {};
    for (const [key, value] of entries) {
      if (!/^[a-z][a-zA-Z0-9_]{0,39}$/.test(key) || !(typeof value === "string" && value.length <= 2000 || typeof value === "number" && Number.isFinite(value) || value === null)) throw new Error("داده بلوک غیرفعال معتبر نیست.");
      output[key] = value as string | number | null;
    }
    return output;
  }
  const permitted = new Set(schema.fields.map((field) => field.name));
  if (Object.keys(props).some((key) => !permitted.has(key))) throw new Error("بلوک افزونه دارای فیلد اضافی است.");
  const output: Record<string, string | number | null> = {};
  for (const field of schema.fields) {
    const current = props[field.name] === undefined ? field.defaultValue : props[field.name];
    if (typeof current !== "string" || current.length > field.maxLength) throw new Error(`مقدار ${field.name} معتبر نیست.`);
    if (field.type === "url" && current && !safeHref(current)) throw new Error(`پیوند ${field.name} معتبر نیست.`);
    if (field.type === "image" && current && !/^[0-9a-f-]{36}$/i.test(current)) throw new Error(`شناسه رسانه ${field.name} معتبر نیست.`);
    output[field.name] = current;
  }
  return output;
}

export function validatePageDocument(value: unknown, extensionSchemas: ExtensionBlockSchema[] = []): PageDocument {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("ساختار صفحه معتبر نیست.");
  const document = value as Record<string, unknown>;
  if (document.schemaVersion !== 1 || !Array.isArray(document.blocks) || document.blocks.length > 100) throw new Error("نسخه یا تعداد بلوک‌های صفحه معتبر نیست.");
  const seen = new Set<string>();
  const blocks: PageBlock[] = document.blocks.map((candidate) => {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) throw new Error("بلوک صفحه معتبر نیست.");
    const row = candidate as Record<string, unknown>;
    const id = typeof row.id === "string" ? row.id : "";
    if (typeof row.type !== "string" || row.type.length === 0) throw new Error("نوع بلوک صفحه معتبر نیست.");
    const type = row.type as PageBlockType;
    if (!/^[0-9a-f-]{36}$/i.test(id) || seen.has(id)) throw new Error("شناسه بلوک تکراری یا نامعتبر است.");
    seen.add(id);
    if (!row.props || typeof row.props !== "object" || Array.isArray(row.props)) throw new Error("تنظیمات بلوک معتبر نیست.");
    const props = row.props as Record<string, unknown>;
    if (!BLOCK_TYPES.has(type as BuiltinPageBlockType)) return { id, type, props: validateExtensionProps(type, props, extensionSchemas) };
    const output: Record<string, string | number | null> = {};
    const text = (key: string, maximum: number, fallback = "") => {
      const current = props[key] === undefined ? fallback : props[key];
      if (typeof current !== "string" || current.length > maximum) throw new Error(`مقدار ${key} معتبر نیست.`);
      output[key] = current;
    };
    const url = (key: string) => { text(key, 500); if (output[key] && !safeHref(String(output[key]))) throw new Error(`پیوند ${key} معتبر نیست.`); };
    const image = (key: string, required = false) => { text(key, 36); if ((required && !output[key]) || (output[key] && !/^[0-9a-f-]{36}$/i.test(String(output[key])))) throw new Error(`شناسه تصویر ${key} معتبر نیست.`); };
    switch (type) {
      case "hero": text("title", 180); text("subtitle", 800); text("buttonLabel", 60); url("buttonHref"); break;
      case "heading": text("text", 180); output.level = Number(props.level ?? 2); if (![2, 3, 4].includes(Number(output.level))) throw new Error("سطح تیتر معتبر نیست."); break;
      case "paragraph": case "quote": text("text", 5000); break;
      case "button": text("label", 60); url("href"); break;
      case "image": image("assetId", true); text("alt", 180); break;
      case "columns": text("leftTitle", 100); text("leftText", 1000); text("rightTitle", 100); text("rightText", 1000); break;
      case "divider": break;
      case "spacer": output.height = Number(props.height ?? 32); if (!Number.isInteger(output.height) || Number(output.height) < 8 || Number(output.height) > 240) throw new Error("اندازه فاصله معتبر نیست."); break;
      case "list": text("items", 4000); if (String(output.items).split("\n").filter(Boolean).length > 30) throw new Error("فهرست حداکثر ۳۰ مورد می‌پذیرد."); break;
      case "card": text("title", 120); text("text", 1000); image("assetId"); text("imageAlt", 180); text("linkLabel", 60); url("href"); break;
      case "cta": text("title", 180); text("text", 800); text("buttonLabel", 60); url("buttonHref"); break;
      case "testimonial": text("quote", 1000); text("person", 100); text("role", 100); break;
    }
    return { id, type, props: output };
  });
  return { schemaVersion: 1, blocks };
}
export function parsePageDocument(json: string | null | undefined, extensionSchemas: ExtensionBlockSchema[] = []): PageDocument {
  if (!json) return defaultPageDocument();
  try { return validatePageDocument(JSON.parse(json), extensionSchemas); } catch { return defaultPageDocument(); }
}
export function createBlock(type: BuiltinPageBlockType, values: Record<string, unknown> = {}): PageBlock {
  const defaults: Record<BuiltinPageBlockType, Record<string, string | number | null>> = {
    hero: { title: "عنوان اصلی", subtitle: "توضیح کوتاه درباره این بخش", buttonLabel: "بیشتر بدانید", buttonHref: "/" },
    heading: { text: "عنوان بخش", level: 2 }, paragraph: { text: "متن خود را اینجا وارد کنید." },
    button: { label: "مشاهده بیشتر", href: "/" }, image: { assetId: String(values.assetId ?? ""), alt: "توضیح تصویر" },
    columns: { leftTitle: "بخش اول", leftText: "توضیحات بخش اول", rightTitle: "بخش دوم", rightText: "توضیحات بخش دوم" },
    quote: { text: "یک نقل‌قول یا پیام مهم." }, divider: {}, spacer: { height: 32 },
    list: { items: "مورد اول\nمورد دوم\nمورد سوم" },
    card: { title: "عنوان کارت", text: "توضیحات کارت", assetId: "", imageAlt: "", linkLabel: "بیشتر بدانید", href: "/" },
    cta: { title: "آماده شروع هستید؟", text: "قدم بعدی را با ما بردارید.", buttonLabel: "شروع کنید", buttonHref: "/" },
    testimonial: { quote: "تجربه همکاری بسیار خوبی بود.", person: "نام مشتری", role: "عنوان یا سمت" },
  };
  return validatePageDocument({ schemaVersion: 1, blocks: [{ id: crypto.randomUUID(), type, props: { ...defaults[type], ...values } }] }).blocks[0];
}
export function createExtensionBlock(schema: ExtensionBlockSchema): PageBlock {
  const props: Record<string, string> = {};
  for (const field of schema.fields) props[field.name] = field.defaultValue;
  return { id: crypto.randomUUID(), type: schema.type as PageBlockType, props };
}
