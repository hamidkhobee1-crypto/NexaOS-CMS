export type ExtensionFieldType = "text" | "textarea" | "url" | "image";

export interface ExtensionBlockField {
  name: string;
  label: string;
  type: ExtensionFieldType;
  maxLength: number;
  defaultValue: string;
}

export interface ExtensionBlockSchema {
  extensionId: string;
  blockName: string;
  type: string;
  title: string;
  fields: ExtensionBlockField[];
}

export function parseExtensionBlockSchema(contentJson: string, extensionId: string, path: string): ExtensionBlockSchema {
  if (!/^[a-z][a-z0-9-]{2,63}$/.test(extensionId) || extensionId.startsWith("nexa-")) throw new Error("شناسه افزونه معتبر یا مجاز نیست.");
  const match = /^blocks\/([a-z][a-z0-9-]{0,47})\.json$/.exec(path);
  if (!match) throw new Error("مسیر Schema بلوک معتبر نیست.");
  let value: unknown;
  try { value = JSON.parse(contentJson); } catch { throw new Error("Schema بلوک JSON معتبر نیست."); }
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Schema بلوک باید یک شیء JSON باشد.");
  const input = value as Record<string, unknown>;
  if (input.version !== 1 || typeof input.title !== "string" || input.title.trim().length < 2 || input.title.length > 80 || !Array.isArray(input.fields) || input.fields.length > 8) {
    throw new Error("ساختار Schema بلوک معتبر نیست.");
  }
  const seen = new Set<string>();
  const fields: ExtensionBlockField[] = input.fields.map((candidate) => {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) throw new Error("تعریف فیلد بلوک معتبر نیست.");
    const field = candidate as Record<string, unknown>;
    const name = typeof field.name === "string" ? field.name : "";
    const label = typeof field.label === "string" ? field.label.trim() : "";
    const type = field.type;
    const maxLength = Number(field.maxLength ?? 500);
    const defaultValue = field.defaultValue === undefined ? "" : field.defaultValue;
    if (!/^[a-z][a-zA-Z0-9_]{0,39}$/.test(name) || seen.has(name)) throw new Error("نام فیلد تکراری یا نامعتبر است.");
    if (!label || label.length > 60 || !["text", "textarea", "url", "image"].includes(String(type))) throw new Error("برچسب یا نوع فیلد معتبر نیست.");
    if (!Number.isInteger(maxLength) || maxLength < 1 || maxLength > 2000) throw new Error("محدودیت طول فیلد معتبر نیست.");
    if (typeof defaultValue !== "string" || defaultValue.length > maxLength) throw new Error("مقدار پیش‌فرض فیلد معتبر نیست.");
    if (type === "image" && defaultValue && !/^[0-9a-f-]{36}$/i.test(defaultValue)) throw new Error("تصویر پیش‌فرض باید شناسه رسانه معتبر باشد.");
    seen.add(name);
    return { name, label, type: type as ExtensionFieldType, maxLength, defaultValue };
  });
  return { extensionId, blockName: match[1], type: `ext:${extensionId}:${match[1]}`, title: input.title.trim(), fields };
}
