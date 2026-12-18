// Guide article page — structured content, EN/FA bodies (AR/ES read the EN body).
import { Link } from "react-router";
import { FreeKitShell } from "../freekit/components/Shell";
import { useFreeKit } from "../freekit/context";
import { GUIDES, findGuide } from "../freekit/guides";
import { loaderLocale, staticToolItems, tFor, FREEKIT_BRAND } from "../freekit/server";
import { IconChevronRight, IconClock, IconBook } from "../freekit/Icons";

function notFound(): never {
  throw new Response("Not found", { status: 404 });
}

export async function loader({ request, params }: { request: Request; params: { slug?: string } }) {
  const guide = findGuide(params.slug ?? "");
  if (!guide) notFound();
  const locale = loaderLocale(request);
  const dict = tFor(locale);
  const bodyLang: "en" | "fa" = locale === "fa" ? "fa" : "en";
  return {
    brand: FREEKIT_BRAND,
    locale,
    guideSlug: guide.slug,
    fkMeta: { title: `${guide.title[bodyLang]} — ${dict.guidesPage.title} | ${FREEKIT_BRAND}`, description: guide.excerpt[bodyLang] },
  };
}

export function meta({ loaderData: data }: { loaderData?: Awaited<ReturnType<typeof loader>> }) {
  return [
    { title: data?.fkMeta.title ?? "Guide — FreeKit" },
    { name: "description", content: data?.fkMeta.description ?? "FreeKit guide." },
  ];
}

export default function GuideArticlePage({ loaderData }: { loaderData: Awaited<ReturnType<typeof loader>> }) {
  return (
    <FreeKitShell brand={loaderData.brand} tools={staticToolItems()}>
      <GuideArticleContent guideSlug={loaderData.guideSlug} />
    </FreeKitShell>
  );
}

function GuideArticleContent({ guideSlug }: { guideSlug: string }) {
  const { t, locale } = useFreeKit();
  const guide = findGuide(guideSlug) ?? GUIDES[0];
  const bodyLang: "en" | "fa" = locale === "fa" ? "fa" : "en";
  const blocks = guide.body[bodyLang];
  const related = GUIDES.filter((item) => item.slug !== guide.slug).slice(0, 3);

  return (
    <div className="fk-container">
        <nav className="fk-crumb" aria-label="Breadcrumb">
          <Link to="/">{t.common.home}</Link>
          <IconChevronRight size={12} className="fk-flip" aria-hidden="true" />
          <Link to="/guides">{t.guidesPage.title}</Link>
          <IconChevronRight size={12} className="fk-flip" aria-hidden="true" />
          <span>{guide.title[bodyLang]}</span>
        </nav>

        <div className="fk-page-head">
          <div>
            <span className="fk-eyebrow"><IconBook size={13} /> {t.guidesPage.title}</span>
            <h1>{guide.title[bodyLang]}</h1>
            <div className="fk-meta-row">
              <span className="fk-badge"><IconClock size={12} /> {guide.minutes} {t.guidesPage.minutes}</span>
            </div>
          </div>
        </div>

        <article className="fk-panel fk-article-body fk-section">
          {blocks.map((block, index) => (
            <GuideBlockView key={index} block={block} />
          ))}
        </article>

        {related.length > 0 ? (
          <section className="fk-section" aria-label={t.guidesPage.relatedTitle}>
            <h2 className="fk-section-title-mark">{t.guidesPage.relatedTitle}</h2>
            <div className="fk-chip-row fk-tools-grid-mt">
              {related.map((item) => (
                <Link className="fk-recent-chip" key={item.slug} to={`/guides/${item.slug}`}>{item.title[bodyLang]}</Link>
              ))}
            </div>
          </section>
        ) : null}

        <div className="fk-section">
          <Link className="fk-btn fk-btn-quiet" to="/guides">{t.guidesPage.back}</Link>
        </div>
      </div>
  );
}

function GuideBlockView({ block }: { block: { h?: string; p?: string; list?: string[]; tip?: string } }) {
  if (block.h) return <h2>{block.h}</h2>;
  if (block.p) return <p>{block.p}</p>;
  if (block.list) return <ul>{block.list.map((item) => <li key={item}>{item}</li>)}</ul>;
  if (block.tip) return <div className="fk-article-tip">{block.tip}</div>;
  return null;
}
