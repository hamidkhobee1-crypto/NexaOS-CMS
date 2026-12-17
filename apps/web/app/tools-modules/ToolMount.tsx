// Client-only mount point for the first-party tools module.
// Loads a tool implementation lazily and records one anonymous usage event.
import { useEffect, useState, type ComponentType } from "react";
import type { ToolLocale, ToolProps } from "./kit.client";

type ToolComponent = ComponentType<ToolProps>;

const MODULES = import.meta.glob<{ default: ToolComponent }>("./modules/*.client.tsx");

const T = {
  fa: { loading: "در حال بارگذاری ابزار…", failed: "بارگذاری ابزار ناموفق بود؛ صفحه را دوباره بارگذاری کنید.", noscript: "برای استفاده از این ابزار باید جاوااسکریپت در مرورگر فعال باشد. فایل‌ها هرگز آپلود نمی‌شوند." },
  en: { loading: "Loading tool…", failed: "Could not load the tool; please reload the page.", noscript: "This tool requires JavaScript in your browser. Files are never uploaded." },
} as const;

export default function ToolMount({ slug, locale }: { slug: string; locale: ToolLocale }) {
  const [Comp, setComp] = useState<ToolComponent | null>(null);
  const [failed, setFailed] = useState(false);
  const strings = locale === "en-US" ? T.en : T.fa;

  useEffect(() => {
    let alive = true;
    setComp(null);
    setFailed(false);
    const loader = MODULES[`./modules/${slug}.client.tsx`];
    if (!loader) {
      setFailed(true);
      return () => { alive = false; };
    }
    loader()
      .then((module) => {
        if (!alive) return;
        setComp(() => module.default);
        fetch("/api/tools/usage", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ toolId: slug }),
        }).catch(() => { /* usage tracking is best-effort */ });
      })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [slug]);

  if (failed) return <div className="notice notice-error">{strings.failed}</div>;
  if (!Comp) return <p className="muted tool-loading">{strings.loading}</p>;
  return <Comp locale={locale} />;
}

export function ToolNoscript({ locale }: { locale: ToolLocale }) {
  return <noscript><div className="notice notice-error">{locale === "en-US" ? T.en.noscript : T.fa.noscript}</div></noscript>;
}
