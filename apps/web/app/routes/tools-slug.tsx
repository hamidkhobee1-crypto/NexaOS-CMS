// Public tool page for the nexa.tools first-party module.
import { Link, useParams } from "react-router";
import { useEffect, useState, type ComponentType } from "react";
import { createDatabase } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { resolveActiveTheme } from "../../../../packages/platform/src/themes/resolve";
import { resolveSiteByHost } from "../../../../packages/core/src/site-resolution";
import { categoryLabel, findTool } from "../../../../packages/tools/src/registry";
import { loadSiteToolState } from "../../../../packages/tools/src/site-tools";
import type { ToolLocale, ToolProps } from "../tools-modules/kit.client";

function notFound(): never {
  throw new Response("Not found", { status: 404 });
}

export async function loader({ request, context, params }: { request: Request; context: unknown; params: { slug?: string } }) {
  const env = getRuntimeEnv(context);
  const db = await createDatabase(env);
  try {
    const tool = findTool(params.slug ?? "");
    if (!tool) notFound();
    const host = new URL(request.url).hostname.toLowerCase();
    const site = await resolveSiteByHost(db, host);
    if (!site) notFound();
    const state = await loadSiteToolState(db, site.id);
    if (!state.active || state.disabled.has(tool.slug)) notFound();
    const theme = await resolveActiveTheme(db, site.id);
    const locale: ToolLocale = site.default_locale === "en-US" ? "en-US" : "fa-IR";
    return {
      siteName: site.name,
      theme,
      locale,
      tool: {
        slug: tool.slug,
        glyph: tool.glyph,
        category: tool.category,
        name: locale === "en-US" ? tool.name.en : tool.name.fa,
        description: locale === "en-US" ? tool.description.en : tool.description.fa,
      },
    };
  } finally { db.close(); }
}

export function meta({ data }: { data?: Awaited<ReturnType<typeof loader>> }) {
  if (!data) return [{ title: "NexaOS" }];
  const fa = data.locale !== "en-US";
  return [
    { title: `${data.tool.name} | ${data.siteName}` },
    { name: "description", content: data.tool.description },
    ...(fa ? [] : [{ name: "description", content: data.tool.description }]),
  ];
}

const T = {
  fa: {
    loading: "در حال بارگذاری ابزار…", noscript: "برای استفاده از این ابزار باید جاوااسکریپت فعال باشد؛ فایل‌ها هرگز آپلود نمی‌شوند.",
    privacy: "پردازش کامل درون مرورگر", back: "همه ابزارها", manage: "مدیریت",
  },
  en: {
    loading: "Loading tool…", noscript: "This tool requires JavaScript; files are never uploaded.",
    privacy: "100% in-browser processing", back: "All tools", manage: "Admin",
  },
} as const;

function ToolIsland({ slug, locale, loadingLabel }: { slug: string; locale: ToolLocale; loadingLabel: string }) {
  const [Mount, setMount] = useState<ComponentType<{ slug: string; locale: ToolLocale }> | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    import("../tools-modules/ToolMount").then((module) => {
      if (alive) setMount(() => module.default);
    }).catch(() => {
      if (alive) setFailed(true);
    });
    return () => { alive = false; };
  }, []);

  if (failed) return null;
  if (!Mount) return <p className="muted tool-loading">{loadingLabel}</p>;
  return <Mount slug={slug} locale={locale} />;
}

export default function ToolPage({ loaderData }: { loaderData: Awaited<ReturnType<typeof loader>> }) {
  const S = loaderData.locale === "en-US" ? T.en : T.fa;
  const dir = loaderData.locale === "en-US" ? "ltr" : "rtl";
  const params = useParams();
  void params;
  return (
    <main className="public-shell page-shell tools-shell" data-theme={loaderData.theme} dir={dir}>
      <header className="topbar container">
        <Link className="brand" to="/"><span className="brand-mark">N</span><span>{loaderData.siteName}</span></Link>
        <nav className="public-nav">
          <Link to="/tools">{S.back}</Link>
          <Link to="/login" className="button button-quiet">{S.manage}</Link>
        </nav>
      </header>
      <article className="container tools-article">
        <div className="page-heading">
          <div>
            <span className="eyebrow">{categoryLabel(loaderData.tool.category, loaderData.locale)}</span>
            <h1><span className="tool-glyph tool-glyph-lg" aria-hidden="true">{loaderData.tool.glyph}</span> {loaderData.tool.name}</h1>
            <p className="muted">{loaderData.tool.description}</p>
          </div>
          <span className="tool-privacy-pill">◈ {S.privacy}</span>
        </div>
        <section className="panel tool-workbench">
          <ToolIsland slug={loaderData.tool.slug} locale={loaderData.locale} loadingLabel={S.loading} />
        </section>
        <noscript><div className="notice notice-error">{S.noscript}</div></noscript>
      </article>
      <footer className="container site-footer"><span>NexaOS Tools · Created by Dr.Hamid</span></footer>
    </main>
  );
}
