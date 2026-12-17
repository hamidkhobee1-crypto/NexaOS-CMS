// Shared FreeKit cards + section pieces — tool card with favorites, category card, article card.
import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { useFreeKit } from "../context";
import { isFavorite, toggleFavorite } from "../storage";
import type { ToolItem } from "../types";
import { IconArrowRight, IconClock, IconFlame, IconStar, IconStarFilled } from "../Icons";

export function SectionHead({ title, subtitle, action }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="fk-section-head">
      <div>
        <h2 className="fk-section-title-mark">{title}</h2>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function ToolCard({ tool }: { tool: ToolItem }) {
  const { t, locale, toast } = useFreeKit();
  const [fav, setFav] = useState(false);

  useEffect(() => {
    setFav(isFavorite(tool.slug));
  }, [tool.slug]);

  function onFav() {
    const next = toggleFavorite(tool.slug);
    setFav(next);
    toast(next ? t.toast.favoriteOn : t.toast.favoriteOff);
  }

  return (
    <article className={`fk-tool-card fk-cat-${tool.category}`}>
      <button type="button" className="fk-fav-btn" data-on={fav ? "true" : undefined} aria-pressed={fav}
        aria-label={fav ? t.toolPage.favoriteRemove : t.toolPage.favoriteAdd} onClick={onFav}>
        {fav ? <IconStarFilled size={16} /> : <IconStar size={16} />}
      </button>
      <Link to={`/tools/${tool.slug}`} className="fk-tool-link" aria-label={tool.name[locale]}>
        <div className="fk-tool-top">
          <span className="fk-tool-glyph" aria-hidden="true">{tool.glyph}</span>
          <strong>{tool.name[locale]}</strong>
        </div>
        <p>{tool.desc[locale]}</p>
        <div className="fk-tool-meta">
          <span className="fk-use-btn">{t.popular.useTool} <IconArrowRight size={13} className="fk-flip" /></span>
          {tool.usageToday > 0 ? <span className="fk-tool-badge"><IconFlame size={11} /> {t.popular.trendingBadge}</span> : null}
        </div>
        {tool.usageTotal > 0 ? <span className="fk-tool-uses">{tool.usageTotal.toLocaleString()} {t.popular.totalUses}</span> : null}
      </Link>
    </article>
  );
}

export function CategoryCard({ categoryKey, count }: { categoryKey: string; count: number }) {
  const { t, locale } = useFreeKit();
  const meta = t.categories.items[categoryKey as keyof typeof t.categories.items];
  return (
    <Link className={`fk-cat-card fk-cat-${categoryKey}`} to={`/categories/${categoryKey}`}>
      <span className="fk-cat-ico" aria-hidden="true">{glyphForCategory(categoryKey)}</span>
      <strong>{meta.name}</strong>
      <small>{meta.desc}</small>
      <span className="fk-cat-count">{count} {t.categories.toolsCount}</span>
    </Link>
  );
}

export function ArticleCard({ article }: { article: { slug: string; title: string; excerpt: string; minutes: number; cover: string; topicLabel: string } }) {
  const { t } = useFreeKit();
  return (
    <Link className="fk-article-card" to={`/guides/${article.slug}`}>
      <span className={`fk-article-cover ${article.cover}`} aria-hidden="true">
        <IconBookArt />
      </span>
      <div className="fk-meta-row">
        <span className="fk-badge">{article.topicLabel}</span>
        <span><IconClock size={12} /> {article.minutes} {t.guidesPage.minutes}</span>
      </div>
      <strong>{article.title}</strong>
      <p className="muted">{article.excerpt}</p>
      <span className="fk-use-btn">{t.guidesPage.read} <IconArrowRight size={13} className="fk-flip" /></span>
    </Link>
  );
}

function IconBookArt() {
  return (
    <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d="M4.5 5.5A2 2 0 0 1 6.5 3.5H19v15.5H6.5a2 2 0 0 0-2 2v-15.5Z" />
      <path d="M4.5 19a2 2 0 0 0 2 2H19" />
      <path d="M8.5 8h7M8.5 11.5h5" />
    </svg>
  );
}

function glyphForCategory(key: string): string {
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
    default: return "⚙";
  }
}
