// Public tools index for the nexa.tools first-party module.
import { Link } from "react-router";
import { createDatabase } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { resolveActiveTheme } from "../../../../packages/platform/src/themes/resolve";
import { resolveSiteByHost } from "../../../../packages/core/src/site-resolution";
import { TOOL_CATEGORIES, categoryLabel, type ToolCategory } from "../../../../packages/tools/src/registry";
import { enabledTools, loadSiteToolState, todayUtc, toolUsageSnapshot } from "../../../../packages/tools/src/site-tools";

function notFound(): never {
  throw new Response("Not found", { status: 404 });
}

export async function loader({ request, context }: { request: Request; context: unknown }) {
  const env = getRuntimeEnv(context);
  const db = await createDatabase(env);
  try {
    const host = new URL(request.url).hostname.toLowerCase();
    const site = await resolveSiteByHost(db, host);
    if (!site) notFound();
    const state = await loadSiteToolState(db, site.id);
    if (!state.active) notFound();
    const [theme, usage] = await Promise.all([
      resolveActiveTheme(db, site.id),
      toolUsageSnapshot(db, site.id, todayUtc()),
    ]);
    const locale = site.default_locale === "en-US" ? "en-US" : "fa-IR";
    const tools = enabledTools(state).map((tool) => ({
      slug: tool.slug,
      glyph: tool.glyph,
      category: tool.category,
      name: locale === "en-US" ? tool.name.en : tool.name.fa,
      description: locale === "en-US" ? tool.description.en : tool.description.fa,
      usageToday: usage.get(tool.slug)?.today ?? 0,
      usageTotal: usage.get(tool.slug)?.total ?? 0,
    }));
    const trending = [...tools].sort((a, b) => b.usageToday - a.usageToday).filter((tool) => tool.usageToday > 0).slice(0, 5);
    return { siteName: site.name, locale, theme, categories: TOOL_CATEGORIES.map((c) => c.key) as ToolCategory[], tools, trending };
  } finally { db.close(); }
}

export function meta({ data }: { data?: Awaited<ReturnType<typeof loader>> }) {
  if (!data) return [{ title: "NexaOS" }];
  const fa = data.locale !== "en-US";
  const title = fa ? `ابزارهای آنلاین رایگان | ${data.siteName}` : `Free Online Tools | ${data.siteName}`;
  const description = fa
    ? "۱۹ ابزار آنلاین رایگان برای تصویر، PDF، متن، محاسبه و سئو — همه پردازش‌ها داخل مرورگر شما انجام می‌شود."
    : "19 free online tools for image, PDF, text, math and SEO — everything runs inside your browser.";
  return [{ title }, { name: "description", content: description }];
}

const T = {
  fa: {
    eyebrow: "NEXA TOOLS", heading: "ابزارهای آنلاین رایگان", intro: "همه ابزارها بدون آپلود و مستقیماً داخل مرورگر شما اجرا می‌شوند؛ هیچ فایلی به سرور ارسال نمی‌شود.",
    trending: "پرکاربرد امروز", useNow: "استفاده از ابزار", today: "امروز", total: "کل", privacy: "پردازش کامل درون مرورگر", noTools: "هنوز ابزاری فعال نشده است.",
    backToSite: "بازگشت به سایت", manage: "مدیریت",
  },
  en: {
    eyebrow: "NEXA TOOLS", heading: "Free Online Tools", intro: "Every tool runs directly in your browser without uploads; no file ever leaves your device.",
    trending: "Trending today", useNow: "Use tool", today: "Today", total: "Total", privacy: "100% in-browser processing", noTools: "No tools are enabled yet.",
    backToSite: "Back to site", manage: "Admin",
  },
} as const;

export default function ToolsIndex({ loaderData }: { loaderData: Awaited<ReturnType<typeof loader>> }) {
  const S = loaderData.locale === "en-US" ? T.en : T.fa;
  const dir = loaderData.locale === "en-US" ? "ltr" : "rtl";
  return (
    <main className={`public-shell page-shell tools-shell`} data-theme={loaderData.theme} dir={dir}>
      <header className="topbar container">
        <Link className="brand" to="/"><span className="brand-mark">N</span><span>{loaderData.siteName}</span></Link>
        <nav className="public-nav">
          <Link to="/">{S.backToSite}</Link>
          <Link to="/login" className="button button-quiet">{S.manage}</Link>
        </nav>
      </header>
      <section className="tools-hero container">
        <span className="eyebrow">{S.eyebrow}</span>
        <h1>{S.heading}</h1>
        <p>{S.intro}</p>
        <span className="tool-privacy-pill">◈ {S.privacy}</span>
      </section>
      {loaderData.trending.length > 0 ? (
        <section className="container tools-trending" aria-label={S.trending}>
          <h2 className="tools-section-title">{S.trending}</h2>
          <div className="tools-trending-row">
            {loaderData.trending.map((tool) => (
              <Link className="tool-trend-card" key={tool.slug} to={`/tools/${tool.slug}`}>
                <span className="tool-glyph" aria-hidden="true">{tool.glyph}</span>
                <span className="tool-trend-name">{tool.name}</span>
                <span className="tool-trend-count">{S.today}: {tool.usageToday}</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
      <section className="container tools-catalog">
        {loaderData.tools.length === 0 ? <p className="muted">{S.noTools}</p> : null}
        {loaderData.categories.map((category) => {
          const group = loaderData.tools.filter((tool) => tool.category === category);
          if (group.length === 0) return null;
          return (
            <div className="tools-category" key={category}>
              <h2 className="tools-section-title">{categoryLabel(category, loaderData.locale)}</h2>
              <div className="tools-grid">
                {group.map((tool) => (
                  <Link className="tool-card panel" key={tool.slug} to={`/tools/${tool.slug}`}>
                    <span className="tool-glyph" aria-hidden="true">{tool.glyph}</span>
                    <h3>{tool.name}</h3>
                    <p>{tool.description}</p>
                    <span className="tool-card-meta">
                      <span className="button button-quiet">{S.useNow} ←</span>
                      {tool.usageTotal > 0 ? <span className="muted">{S.total}: {tool.usageTotal}</span> : null}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </section>
      <footer className="container site-footer"><span>NexaOS Tools · Created by Dr.Hamid</span></footer>
    </main>
  );
}
