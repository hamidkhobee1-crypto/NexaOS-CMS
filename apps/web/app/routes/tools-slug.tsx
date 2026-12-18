// Tool detail — hero, live tool island (lazy ToolMount), how-to steps, FAQ, related tools.
// Without an installed site (pre-setup / host not registered) the page serves the
// static registry payload instead of 404, mirroring the FREEKIT_DEMO branch.
import { useEffect, useState, type ComponentType } from "react";
import { Link } from "react-router";
import { createDatabase } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { resolveSiteByHost } from "../../../../packages/core/src/site-resolution";
import { findTool } from "../../../../packages/tools/src/registry";
import { enabledTools, loadSiteToolState, toolUsageSnapshot, todayUtc } from "../../../../packages/tools/src/site-tools";
import { FreeKitShell } from "../freekit/components/Shell";
import { useFreeKit } from "../freekit/context";
import { toolItemsForState } from "../freekit/catalog";
import { TOOL_HELP } from "../freekit/tool-help";
import { DEMO_SITE } from "../freekit/demo";
import { pushRecentTool, isFavorite, toggleFavorite } from "../freekit/storage";
import { loaderLocale, staticToolItems, tFor, FREEKIT_BRAND } from "../freekit/server";
import { ToolCard } from "../freekit/components/Cards";
import { IconChevronRight, IconShield, IconBook, IconStar, IconStarFilled } from "../freekit/Icons";
import type { ToolLocale, ToolProps } from "../tools-modules/kit.client";
import type { ToolItem } from "../freekit/types";

function notFound(): never {
  throw new Response("Not found", { status: 404 });
}

function relatedItems(all: ToolItem[], slug: string, category: string): ToolItem[] {
  return all.filter((tool) => tool.category === category && tool.slug !== slug).slice(0, 4);
}

export async function loader({ request, context, params }: { request: Request; context: unknown; params: { slug?: string } }) {
  const tool = findTool(params.slug ?? "");
  if (!tool) notFound();
  const locale = loaderLocale(request);
  const dict = tFor(locale);
  const helpLocale = locale === "fa" ? "fa" : "en";
  const fkMeta = { title: `${tool.name[helpLocale]} | ${FREEKIT_BRAND}`, description: tool.description[helpLocale] };

  const env = getRuntimeEnv(context);
  if (env.FREEKIT_DEMO === "1") {
    const all = staticToolItems();
    const current = all.find((item) => item.slug === tool.slug);
    if (!current) notFound();
    return { brand: DEMO_SITE.name, locale, fkMeta, tool: current, all, related: relatedItems(all, current.slug, current.category) };
  }
  const db = await createDatabase(env);
  try {
    const site = await resolveSiteByHost(db, new URL(request.url).hostname.toLowerCase());
    if (!site) {
      // No site row yet (installation pending or unknown host): keep the public hub
      // fully usable with static catalog data — a 404 here would break every card link.
      const all = staticToolItems();
      const current = all.find((item) => item.slug === tool.slug);
      if (!current) notFound();
      return { brand: FREEKIT_BRAND, locale, fkMeta, tool: current, all, related: relatedItems(all, current.slug, current.category) };
    }
    const state = await loadSiteToolState(db, site.id);
    if (!state.active || state.disabled.has(tool.slug)) notFound();
    const usage = await toolUsageSnapshot(db, site.id, todayUtc());
    const all = toolItemsForState(enabledTools(state), usage);
    const current = all.find((item) => item.slug === tool.slug);
    if (!current) notFound();
    return { brand: site.name || FREEKIT_BRAND, locale, fkMeta, tool: current, all, related: relatedItems(all, current.slug, current.category) };
  } finally { db.close(); }
}

export function meta({ loaderData: data }: { loaderData?: Awaited<ReturnType<typeof loader>> }) {
  return [
    { title: data?.fkMeta.title ?? "FreeKit" },
    { name: "description", content: data?.fkMeta.description ?? "Free online tool." },
  ];
}

function ToolIsland({ slug, locale }: { slug: string; locale: ToolLocale }) {
  const { t } = useFreeKit();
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

  useEffect(() => {
    pushRecentTool(slug);
  }, [slug]);

  if (failed) return <div className="notice notice-error">{t.toolPage.notFound}</div>;
  if (!Mount) return <div className="fk-skeleton fk-skeleton-block" aria-hidden="true" />;
  return <Mount slug={slug} locale={locale} />;
}

function Faq({ items }: { items: Array<{ q: string; a: string }> }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="fk-faq">
      {items.map((item, index) => (
        <div className="fk-faq-item" key={item.q}>
          <button type="button" className="fk-faq-q" aria-expanded={open === index} onClick={() => setOpen(open === index ? -1 : index)}>
            {item.q}
            <IconChevronRight size={15} className="fk-rot-90" aria-hidden="true" data-open={open === index ? "true" : undefined} />
          </button>
          {open === index ? <div className="fk-faq-a">{item.a}</div> : null}
        </div>
      ))}
    </div>
  );
}

function FavoriteButton({ slug }: { slug: string }) {
  const { t, toast } = useFreeKit();
  const [fav, setFav] = useState(false);
  useEffect(() => { setFav(isFavorite(slug)); }, [slug]);
  return (
    <button type="button" className="fk-btn fk-btn-quiet fk-btn-sm" data-on={fav ? "true" : undefined}
      onClick={() => {
        const next = toggleFavorite(slug);
        setFav(next);
        toast(next ? t.toast.favoriteOn : t.toast.favoriteOff);
      }} aria-pressed={fav}>
      {fav ? <IconStarFilled size={14} /> : <IconStar size={14} />} {fav ? t.toolPage.favoriteRemove : t.toolPage.favoriteAdd}
    </button>
  );
}

export default function ToolPage({ loaderData }: { loaderData: Awaited<ReturnType<typeof loader>> }) {
  return (
    <FreeKitShell brand={loaderData.brand} tools={loaderData.all}>
      <ToolPageContent loaderData={loaderData} />
    </FreeKitShell>
  );
}

function ToolPageContent({ loaderData }: { loaderData: Awaited<ReturnType<typeof loader>> }) {
  const { t, locale } = useFreeKit();
  const help = TOOL_HELP[loaderData.tool.slug];
  const helpLang: "en" | "fa" = locale === "fa" ? "fa" : "en";
  const steps = help?.steps[helpLang] ?? [];
  const faq = help?.faq[helpLang] ?? [];
  const toolLocale: ToolLocale = locale === "fa" ? "fa-IR" : "en-US";

  return (
    <div className="fk-container">
        <nav className="fk-crumb" aria-label="Breadcrumb">
          <Link to="/">{t.common.home}</Link>
          <IconChevronRight size={12} className="fk-flip" aria-hidden="true" />
          <Link to="/tools">{t.toolPage.back}</Link>
          <IconChevronRight size={12} className="fk-flip" aria-hidden="true" />
          <span>{loaderData.tool.name[locale]}</span>
        </nav>

        <section className={`fk-tool-hero fk-cat-${loaderData.tool.category}`}>
          <div className="fk-tool-hero-copy">
            <span className="fk-eyebrow fk-eyebrow-gold">{t.categories.items[loaderData.tool.category as keyof typeof t.categories.items]?.name}</span>
            <h1><span className="fk-tool-glyph" aria-hidden="true">{loaderData.tool.glyph}</span> {loaderData.tool.name[locale]}</h1>
            <p className="fk-lead">{loaderData.tool.desc[locale]}</p>
          </div>
          <div className="fk-tool-hero-side">
            <span className="fk-privacy-pill"><IconShield size={14} /> {t.toolPage.privacy}</span>
            <FavoriteButton slug={loaderData.tool.slug} />
          </div>
        </section>

        <section className="panel fk-tool-workbench" aria-label={loaderData.tool.name[locale]}>
          <ToolIsland slug={loaderData.tool.slug} locale={toolLocale} />
          <noscript><div className="notice notice-error">{t.toolPage.privacy}</div></noscript>
        </section>

        {steps.length > 0 ? (
          <section className="fk-section" aria-label={t.toolPage.howTo}>
            <div className="fk-tool-help-grid">
              <div className="fk-panel">
                <h2 className="fk-tight-title"><IconBook size={17} className="fk-inline-ico" /> {t.toolPage.howTo}</h2>
                <ol className="fk-steps">
                  {steps.map((step) => <li key={step}>{step}</li>)}
                </ol>
              </div>
              {faq.length > 0 ? (
                <div className="fk-panel">
                  <h2 className="fk-tight-title">{t.toolPage.faq}</h2>
                  <Faq items={faq} />
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        {loaderData.related.length > 0 ? (
          <section className="fk-section" aria-label={t.toolPage.related}>
            <h2 className="fk-section-title-mark">{t.toolPage.related}</h2>
            <div className="fk-tools-grid fk-tools-grid-mt">
              {loaderData.related.map((tool) => <ToolCard key={tool.slug} tool={tool} />)}
            </div>
          </section>
        ) : null}
      </div>
  );
}
