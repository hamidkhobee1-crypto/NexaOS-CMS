// Guides hub — searchable list of practical tutorials (static content, no DB).
import { useMemo, useState } from "react";
import { FreeKitShell } from "../freekit/components/Shell";
import { useFreeKit } from "../freekit/context";
import { GUIDES, type GuideTopic } from "../freekit/guides";
import { loaderLocale, tFor, FREEKIT_BRAND } from "../freekit/server";
import { staticToolItems } from "../freekit/server";
import { ArticleCard } from "../freekit/components/Cards";
import { IconBook, IconSearch } from "../freekit/Icons";

const COVERS: Record<GuideTopic, string> = {
  basics: "fk-cover-emerald",
  seo: "fk-cover-indigo",
  design: "fk-cover-rose",
  money: "fk-cover-gold",
};

export async function loader({ request }: { request: Request }) {
  const locale = loaderLocale(request);
  const dict = tFor(locale);
  return {
    brand: FREEKIT_BRAND,
    locale,
    fkMeta: { title: dict.meta.guidesTitle, description: dict.guidesPage.subtitle },
  };
}

export function meta({ loaderData: data }: { loaderData?: Awaited<ReturnType<typeof loader>> }) {
  return [
    { title: data?.fkMeta.title ?? "Guides — FreeKit" },
    { name: "description", content: data?.fkMeta.description ?? "Short, practical guides." },
  ];
}

export default function GuidesPage({ loaderData }: { loaderData: Awaited<ReturnType<typeof loader>> }) {
  return (
    <FreeKitShell brand={loaderData.brand} tools={staticToolItems()}>
      <GuidesContent />
    </FreeKitShell>
  );
}

function GuidesContent() {
  const { t, locale } = useFreeKit();
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<"all" | GuideTopic>("all");
  const bodyLang: "en" | "fa" = locale === "fa" ? "fa" : "en";

  const topicLabel = (key: GuideTopic): string => topicNames(bodyLang)[key];

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GUIDES
      .filter((guide) => (topic === "all" ? true : guide.topic === topic))
      .filter((guide) => {
        if (!q) return true;
        return [guide.title.en, guide.title.fa, guide.excerpt.en, guide.excerpt.fa].join(" ").toLowerCase().includes(q);
      });
  }, [query, topic]);

  return (
    <div className="fk-container">
        <div className="fk-page-head">
          <div>
            <span className="fk-eyebrow"><IconBook size={13} /> {t.nav.guides}</span>
            <h1>{t.guidesPage.title}</h1>
            <p className="fk-lead">{t.guidesPage.subtitle}</p>
          </div>
        </div>

        <div className="fk-search-wrap">
          <form className="fk-search" role="search" onSubmit={(event) => event.preventDefault()}>
            <IconSearch size={20} className="fk-search-ico" aria-hidden="true" />
            <input className="fk-search-input" value={query} onChange={(event) => setQuery(event.target.value)}
              placeholder={t.guidesPage.searchPlaceholder} aria-label={t.search.label} autoComplete="off" />
          </form>
        </div>

        <div className="fk-toolbar">
          <div className="fk-chip-row" role="group" aria-label={t.guidesPage.all}>
            <button type="button" className="fk-chip" data-on={topic === "all" ? "true" : undefined} onClick={() => setTopic("all")}>
              {t.guidesPage.all} <small>{GUIDES.length}</small>
            </button>
            {(["basics", "seo", "design", "money"] as GuideTopic[]).map((key) => (
              <button type="button" key={key} className="fk-chip" data-on={topic === key ? "true" : undefined} onClick={() => setTopic(key)}>
                {topicLabel(key)} <small>{GUIDES.filter((guide) => guide.topic === key).length}</small>
              </button>
            ))}
          </div>
        </div>

        {list.length === 0 ? (
          <div className="fk-empty">
            <IconBook size={30} />
            <strong>{t.guidesPage.empty}</strong>
          </div>
        ) : (
          <section className="fk-section">
            <div className="fk-article-grid">
              {list.map((guide) => (
                <ArticleCard key={guide.slug} article={{
                  slug: guide.slug,
                  title: guide.title[bodyLang],
                  excerpt: guide.excerpt[bodyLang],
                  minutes: guide.minutes,
                  cover: COVERS[guide.topic],
                  topicLabel: topicLabel(guide.topic),
                }} />
              ))}
            </div>
          </section>
        )}
      </div>
  );
}

function topicNames(lang: "en" | "fa"): Record<GuideTopic, string> {
  return lang === "fa"
    ? { basics: "مبانی", seo: "سئو", design: "طراحی", money: "پول و پس‌انداز" }
    : { basics: "Basics", seo: "SEO", design: "Design", money: "Money" };
}
