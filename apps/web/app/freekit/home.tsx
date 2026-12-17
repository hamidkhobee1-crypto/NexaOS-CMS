// FreeKit home hub — hero, inline search with live suggestions, categories,
// popular tools (from real usage data), trust bar and closing CTA.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useFreeKit } from "./context";
import { categoriesWithTools, toolsForCategory } from "./catalog";
import { readRecentTools } from "./storage";
import type { ToolItem } from "./types";
import { HeroArt, HeroWave, IconArrowRight, IconBook, IconDevices, IconFlame, IconInfinity, IconRocket, IconSearch, IconShield, IconZap } from "./Icons";
import { CategoryCard, SectionHead, ToolCard } from "./components/Cards";

const POPULAR_FALLBACK = ["image-compressor", "merge-pdf", "word-counter", "unit-converter", "color-converter"];

export function FreeKitHome({ tools }: { tools: ToolItem[] }) {
  const { t, locale } = useFreeKit();
  const [recents, setRecents] = useState<string[]>([]);

  useEffect(() => {
    setRecents(readRecentTools());
  }, []);

  const recentTools = recents
    .map((slug) => tools.find((tool) => tool.slug === slug))
    .filter((tool): tool is ToolItem => Boolean(tool));

  const popular = useMemo(() => {
    const hasUsage = tools.some((tool) => tool.usageTotal > 0);
    if (hasUsage) {
      return [...tools].sort((a, b) => (b.usageToday - a.usageToday) || (b.usageTotal - a.usageTotal)).slice(0, 5);
    }
    return POPULAR_FALLBACK
      .map((slug) => tools.find((tool) => tool.slug === slug))
      .filter((tool): tool is ToolItem => Boolean(tool));
  }, [tools]);
  const hasUsage = tools.some((tool) => tool.usageTotal > 0);

  const catKeys = categoriesWithTools();

  return (
    <div className="fk-container">
      <Hero toolsCount={tools.length} />
      <SearchBar tools={tools} />
      {recentTools.length > 0 ? (
        <section className="fk-section" aria-label={t.recent.title}>
          <div className="fk-recent">
            <span className="fk-eyebrow"><IconZap size={13} /> {t.recent.titleShort}</span>
            {recentTools.map((tool) => (
              <Link className="fk-recent-chip" key={tool.slug} to={`/tools/${tool.slug}`}>
                <span aria-hidden="true">{tool.glyph}</span> {tool.name[locale]}
              </Link>
            ))}
          </div>
        </section>
      ) : null}
      <section className="fk-section" aria-label={t.categories.title}>
        <SectionHead title={t.categories.title} subtitle={t.categories.subtitle} />
        <div className="fk-cats">
          {catKeys.map((key) => (
            <CategoryCard key={key} categoryKey={key} count={toolsForCategory(key).length} />
          ))}
        </div>
      </section>
      <section className="fk-section" aria-label={t.popular.title}>
        <SectionHead
          title={t.popular.title}
          subtitle={hasUsage ? t.popular.subtitle : t.popular.defaultNote}
          action={<Link className="fk-btn fk-btn-quiet fk-btn-sm" to="/tools">{t.common.viewAll} <IconArrowRight size={13} className="fk-flip" /></Link>}
        />
        <div className="fk-tools-grid">
          {popular.map((tool) => <ToolCard key={tool.slug} tool={tool} />)}
        </div>
      </section>
      <TrustBar />
      <CtaBanner />
    </div>
  );
}

/* ---------- Hero ---------- */
function Hero({ toolsCount }: { toolsCount: number }) {
  const { t } = useFreeKit();
  return (
    <section className="fk-hero" aria-label={t.hero.titleA}>
      <div className="fk-hero-inner">
        <div>
          <span className="fk-hero-badge"><IconShield size={13} /> {t.hero.badge}</span>
          <h1>
            {t.hero.titleA}<br />
            <span className="fk-hero-gold">{t.hero.titleB}</span>
          </h1>
          <p className="fk-hero-sub">{t.hero.subtitle}</p>
          <div className="fk-hero-actions">
            <Link className="fk-btn fk-btn-gold" to="/tools">{t.hero.cta} <IconArrowRight size={15} className="fk-flip" /></Link>
            <Link className="fk-btn fk-btn-ghost-dark" to="/guides"><IconBook size={15} /> {t.hero.secondaryCta}</Link>
          </div>
        </div>
        <div className="fk-hero-art" aria-hidden="true">
          <HeroArt />
        </div>
      </div>
      <HeroWave />
      <span className="fk-visually-hidden">{toolsCount} {t.common.tools}</span>
    </section>
  );
}

/* ---------- Inline search with live suggestions ---------- */
function SearchBar({ tools }: { tools: ToolItem[] }) {
  const { t, locale, openSearch } = useFreeKit();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [cursor, setCursor] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return tools.filter((tool) => [
      tool.name[locale], tool.name.en, tool.name.fa, tool.desc[locale], tool.desc.en, tool.desc.fa, tool.slug,
    ].join(" ").toLowerCase().includes(q)).slice(0, 7);
  }, [query, tools, locale]);

  useEffect(() => { setCursor(0); }, [query]);

  useEffect(() => {
    function onDocDown(event: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) setFocused(false);
    }
    document.addEventListener("mousedown", onDocDown);
    return () => document.removeEventListener("mousedown", onDocDown);
  }, []);

  function go(slug: string) {
    setQuery("");
    setFocused(false);
    navigate(`/tools/${slug}`);
  }

  const isOpen = focused && (query.trim().length > 0);

  return (
    <div className="fk-search-wrap" ref={wrapRef}>
      <form className="fk-search" role="search" onSubmit={(event) => {
        event.preventDefault();
        if (results[cursor]) go(results[cursor].slug);
      }}>
        <IconSearch size={20} className="fk-search-ico" aria-hidden="true" />
        <input className="fk-search-input" value={query}
          placeholder={t.search.placeholder}
          aria-label={t.search.label}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => setFocused(true)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") { event.preventDefault(); setCursor((c) => Math.min(c + 1, Math.max(results.length - 1, 0))); }
            else if (event.key === "ArrowUp") { event.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
            else if (event.key === "Enter" && results[cursor]) go(results[cursor].slug);
            else if (event.key === "Escape") setFocused(false);
          }}
          autoComplete="off" />
        {results.length === 0 && query.trim() && focused ? null : (
          <button type="button" className="fk-search-kbd" onClick={openSearch} aria-label={t.search.hint}>
            {isMac ? "⌘K" : "Ctrl K"}
          </button>
        )}
        <button type="submit" className="fk-btn fk-btn-primary fk-btn-sm fk-search-go">{t.search.button}</button>
      </form>
      {isOpen ? (
        <div className="fk-suggest" role="listbox">
          {results.length === 0 ? (
            <div className="fk-suggest-empty">
              <strong>{t.search.empty}</strong>
              <small>{t.search.emptyHint}</small>
            </div>
          ) : results.map((tool, index) => (
            <button type="button" role="option" aria-selected={index === cursor} key={tool.slug}
              className="fk-suggest-item" data-cursor={index === cursor ? "true" : undefined}
              onMouseEnter={() => setCursor(index)} onClick={() => go(tool.slug)}>
              <span className={`fk-tool-glyph fk-tool-glyph-sm fk-cat-${tool.category}`} aria-hidden="true">{tool.glyph}</span>
              <span>
                <strong>{tool.name[locale]}</strong>
                <small>{tool.desc[locale]}</small>
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/* ---------- Trust bar ---------- */
function TrustBar() {
  const { t } = useFreeKit();
  const items = [
    { icon: IconRocket, ...t.trust.fast },
    { icon: IconShield, ...t.trust.secure },
    { icon: IconInfinity, ...t.trust.free },
    { icon: IconDevices, ...t.trust.devices },
  ];
  return (
    <section className="fk-trust" aria-label={t.trust.fast.title}>
      {items.map((item) => (
        <div className="fk-trust-item" key={item.title}>
          <span className="fk-trust-ico" aria-hidden="true"><item.icon size={20} /></span>
          <div>
            <strong>{item.title}</strong>
            <small>{item.desc}</small>
          </div>
        </div>
      ))}
    </section>
  );
}

/* ---------- CTA ---------- */
function CtaBanner() {
  const { t } = useFreeKit();
  return (
    <section className="fk-cta" aria-label={t.cta.title}>
      <h2>{t.cta.title}</h2>
      <p>{t.cta.subtitle}</p>
      <Link className="fk-btn fk-btn-gold" to="/tools">{t.cta.button} <IconArrowRight size={15} className="fk-flip" /></Link>
    </section>
  );
}
