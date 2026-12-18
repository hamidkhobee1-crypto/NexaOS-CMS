// Category page — intro, tools of the category, other categories.
// Without an installed site (pre-setup / host not registered) it serves the static
// registry slice instead of 404, mirroring the FREEKIT_DEMO branch.
import { Link } from "react-router";
import { createDatabase } from "../../../../packages/database/src/client";
import { getRuntimeEnv } from "../../../../packages/core/src/env";
import { resolveSiteByHost } from "../../../../packages/core/src/site-resolution";
import { enabledTools, loadSiteToolState, toolUsageSnapshot, todayUtc } from "../../../../packages/tools/src/site-tools";
import { FreeKitShell } from "../freekit/components/Shell";
import { useFreeKit } from "../freekit/context";
import { toolItemsForState, categoriesWithTools, FREEKIT_CATEGORY_ORDER, type FreeKitCategoryKey } from "../freekit/catalog";
import { DEMO_SITE } from "../freekit/demo";
import { loaderLocale, staticToolItems, tFor, FREEKIT_BRAND } from "../freekit/server";
import { ToolCard } from "../freekit/components/Cards";
import { IconChevronRight, IconAlert } from "../freekit/Icons";
import type { ToolItem } from "../freekit/types";

function notFound(): never {
  throw new Response("Not found", { status: 404 });
}

function isCategoryKey(key: string | undefined): key is FreeKitCategoryKey {
  return typeof key === "string" && (FREEKIT_CATEGORY_ORDER as readonly string[]).includes(key);
}

export async function loader({ request, context, params }: { request: Request; context: unknown; params: { key?: string } }) {
  if (!isCategoryKey(params.key)) notFound();
  const key: FreeKitCategoryKey = params.key;
  const locale = loaderLocale(request);
  const dict = tFor(locale);
  const catName = dict.categories.items[key].name;
  const fkMeta = { title: `${catName} — ${FREEKIT_BRAND}`, description: dict.categories.items[key].desc };

  const env = getRuntimeEnv(context);
  if (env.FREEKIT_DEMO === "1") {
    return { key, brand: DEMO_SITE.name, locale, fkMeta, tools: staticToolItems().filter((tool) => tool.category === key), otherCats: categoriesWithTools().filter((k) => k !== key) };
  }
  const db = await createDatabase(env);
  try {
    const site = await resolveSiteByHost(db, new URL(request.url).hostname.toLowerCase());
    if (!site) {
      // No site row yet (installation pending or unknown host): keep the public hub
      // fully usable with static catalog data — a 404 here would break category links.
      return { key, brand: FREEKIT_BRAND, locale, fkMeta, tools: staticToolItems().filter((tool) => tool.category === key), otherCats: categoriesWithTools().filter((k) => k !== key) };
    }
    const state = await loadSiteToolState(db, site.id);
    const usage = state.active ? await toolUsageSnapshot(db, site.id, todayUtc()) : new Map<string, { today: number; total: number }>();
    const all = toolItemsForState(enabledTools(state), usage);
    return { key, brand: site.name || FREEKIT_BRAND, locale, fkMeta, tools: all.filter((tool: ToolItem) => tool.category === key), otherCats: categoriesWithTools().filter((k) => k !== key) };
  } finally { db.close(); }
}

export function meta({ loaderData: data }: { loaderData?: Awaited<ReturnType<typeof loader>> }) {
  return [
    { title: data?.fkMeta.title ?? "Category — FreeKit" },
    { name: "description", content: data?.fkMeta.description ?? "FreeKit category." },
  ];
}

export default function CategoryPage({ loaderData }: { loaderData: Awaited<ReturnType<typeof loader>> }) {
  return (
    <FreeKitShell brand={loaderData.brand} tools={loaderData.tools.length > 0 ? loaderData.tools : staticToolItems()}>
      <CategoryContent loaderData={loaderData} />
    </FreeKitShell>
  );
}

function CategoryContent({ loaderData }: { loaderData: Awaited<ReturnType<typeof loader>> }) {
  const { t } = useFreeKit();
  const key = loaderData.key;
  const meta = t.categories.items[key];

  return (
    <div className="fk-container">
        <nav className="fk-crumb" aria-label="Breadcrumb">
          <Link to="/">{t.common.home}</Link>
          <IconChevronRight size={12} className="fk-flip" aria-hidden="true" />
          <Link to="/tools">{t.toolPage.back}</Link>
          <IconChevronRight size={12} className="fk-flip" aria-hidden="true" />
          <span>{meta.name}</span>
        </nav>

        <section className={`fk-cat-hero fk-cat-${key}`}>
          <span className="fk-cat-ico" aria-hidden="true">{glyph(key)}</span>
          <h1>{meta.name}</h1>
          <p className="fk-lead">{meta.desc}</p>
          <p className="fk-meta-row">
            <span className="fk-badge">{loaderData.tools.length} {t.categoryPage.toolsIn}</span>
          </p>
        </section>

        {loaderData.tools.length === 0 ? (
          <div className="fk-empty">
            <IconAlert size={30} />
            <strong>{t.categoryPage.empty}</strong>
            <small>{t.categoryPage.emptyHint}</small>
            <Link className="fk-btn fk-btn-primary fk-btn-sm" to="/tools">{t.cta.button}</Link>
          </div>
        ) : (
          <section className="fk-section" aria-label={meta.name}>
            <div className="fk-tools-grid">
              {loaderData.tools.map((tool) => <ToolCard key={tool.slug} tool={tool} />)}
            </div>
          </section>
        )}

        {loaderData.otherCats.length > 0 ? (
          <section className="fk-section" aria-label={t.categoryPage.related}>
            <h2 className="fk-section-title-mark">{t.categoryPage.related}</h2>
            <div className="fk-chip-row fk-tools-grid-mt">
              {loaderData.otherCats.map((other) => (
                <Link className={`fk-chip fk-cat-${other}`} key={other} to={`/categories/${other}`}>
                  {t.categories.items[other].name}
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </div>
  );
}

function glyph(key: string): string {
  switch (key) {
    case "text": return "Aa";
    case "image": return "▩";
    case "pdf": return "⊞";
    case "developer": return "⌁";
    case "qr": return "◧";
    case "calc": return "%";
    case "security": return "◈";
    case "design": return "◍";
    case "datetime": return "◷";
    default: return "◈";
  }
}
