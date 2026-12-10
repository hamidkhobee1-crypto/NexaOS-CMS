export function currencyFractionDigits(currency: string): number {
  if (!/^[A-Z]{3}$/.test(currency)) throw new Error("Currency must be a three-letter uppercase ISO code.");
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    throw new Error("Unsupported currency code.");
  }
}

export function parseMoneyToMinor(input: string, currency: string): number | null {
  const digits = currencyFractionDigits(currency);
  const value = input.trim();
  const match = /^(0|[1-9]\d{0,11})(?:\.(\d{1,3}))?$/.exec(value);
  if (!match) return null;
  const fraction = match[2] ?? "";
  if (fraction.length > digits) return null;
  const scale = 10 ** digits;
  const minor = Number(match[1]) * scale + Number((fraction + "0".repeat(digits)).slice(0, digits) || 0);
  return Number.isSafeInteger(minor) && minor >= 0 && minor <= 9_999_999_999_99 ? minor : null;
}

export function formatMinorAmount(value: number, currency: string, locale = "fa-IR"): string {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error("Minor currency amount must be a non-negative safe integer.");
  const digits = currencyFractionDigits(currency);
  const amount = value / (10 ** digits);
  return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(amount);
}

export function minorAmountToInput(value: number, currency: string): string {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error("Minor currency amount must be a non-negative safe integer.");
  const digits = currencyFractionDigits(currency);
  return (value / (10 ** digits)).toFixed(digits);
}
