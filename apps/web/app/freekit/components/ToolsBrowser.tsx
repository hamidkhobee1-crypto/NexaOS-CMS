// All Tools browser — live search, category chips, favorites filter, sorting,
// load-more paging and honest empty states. Pure client-side over loader data.
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { useFreeKit } from "../context";
import { isFavorite } from "../storage";
import { categoriesWithTools } from "../catalog";
import type { ToolItem } from "../types";
import { ToolCard } from "./Cards";
import { IconFilter, IconSearch, IconAlert, IconStarFilled } from "../Icons";

const PAGE_SIZE = 12;

export function ToolsBrowser({ tools }: { tools: ToolItem[] }) {
  const { t, locale } = useFreeKit();
  const [params, setParams] = useSearchParams();
  const sortParam = params.get("sort") ?? "default";
  const categoryParam = params.get("category") ?? "all";
  const [query, setQuery] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favTick, setFavTick] = useState(0);
  const [visible, setVisible] = useState(PAGE_SIZE);

  useEffect(() => { setVisible(PAGE_SIZE); }, [query, categoryParam, sortParam, favoritesOnly]);

  const hasUsage = useMemo(() => tools.some((tool) => tool.usageTotal > 0), [tools]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = tools.filter((tool) => {
      if (categoryParam !== "all" && tool.category !== categoryParam) return false;
      if (favoritesOnly && !isFavorite(tool.slug)) return false;
      if (!q) return true;
      return [tool.name[locale], tool.name.en, tool.name.fa, tool.desc[locale], tool.desc.en, tool.desc.fa, tool.slug]
        .join(" ").toLowerCase().includes(q);
    });
    if (sortParam === "popular" || sortParam === "trending") {
      list = [...list].sort((a, b) => (b.usageToday - a.usageToday) || (b.usageTotal - a.usageTotal));
    } else if (sortParam === "name" || sortParam === "default") {
      list = [...list].sort((a, b) => a.name[locale].localeCompare(b.name[locale]));
    } else if (sortParam === "category") {
      list = [...list].sort((a, b) => a.category.localeCompare(b.category) || a.slug.localeCompare(b.slug));
    } else if (sortParam === "new") {
      list = [...list].reverse();
    }
    return list;
  }, [tools, query, categoryParam, sortParam, favoritesOnly, locale, favTick]);

  const shown = filtered.slice(0, visible);
  const catKeys = categoriesWithTools();

  function pickCategory(key: string) {
    setFavoritesOnly(false);
    if (key === "all") {
      const next = new URLSearchParams(params);
      next.delete("category");
      setParams(next, { replace: true });
    } else {
      setParams({ ...Object.fromEntries(params), category: key, ...(params.get("sort") ? {} : {}) }, { replace: true });
    }
  }

  return (
    <div className="fk-container">
      <div className="fk-page-head">
        <div>
          <span className="fk-eyebrow"><IconFilter size={13} /> {t.nav.tools}</span>
          <h1>{t.toolsPage.title}</h1>
          <p className="fk-lead">{t.toolsPage.subtitle}</p>
        </div>
      </div>

      <div className="fk-search-wrap">
        <form className="fk-search" role="search" onSubmit={(event) => event.preventDefault()}>
          <IconSearch size={20} className="fk-search-ico" aria-hidden="true" />
          <input className="fk-search-input" value={query} onChange={(event) => setQuery(event.target.value)}
            placeholder={t.toolsPage.searchPlaceholder} aria-label={t.search.label} autoComplete="off" />
        </form>
      </div>

      <div className="fk-toolbar">
        <div className="fk-chip-row" role="group" aria-label={t.toolsPage.filter}>
          <button type="button" className="fk-chip" data-on={categoryParam === "all" && !favoritesOnly ? "true" : undefined} onClick={() => pickCategory("all")}>
            {t.toolsPage.all} <small>{tools.length}</small>
          </button>
          {catKeys.map((key) => {
            const count = tools.filter((tool) => tool.category === key).length;
            return (
              <button type="button" key={key} className={`fk-chip fk-cat-${key}`} data-on={categoryParam === key && !favoritesOnly ? "true" : undefined} onClick={() => pickCategory(key)}>
                {t.categories.items[key as keyof typeof t.categories.items].name} <small>{count}</small>
              </button>
            );
          })}
          <button type="button" className="fk-chip" data-on={favoritesOnly ? "true" : undefined} onClick={() => { setFavoritesOnly((v) => !v); setFavTick((tick) => tick + 1); }}>
            <IconStarFilled size={12} /> {t.toolsPage.favorites}
          </button>
        </div>
        <div className="fk-toolbar-field fk-toolbar-field-push">
          <span>{t.toolsPage.sort}</span>
          <select className="fk-select" value={sortParam} onChange={(event) => {
            const next = new URLSearchParams(params);
            if (event.target.value === "default") next.delete("sort"); else next.set("sort", event.target.value);
            setParams(next, { replace: true });
          }} aria-label={t.toolsPage.sort}>
            <option value="default">{t.toolsPage.sortName}</option>
            <option value="popular">{t.toolsPage.sortPopular}</option>
            <option value="category">{t.toolsPage.sortCategory}</option>
            <option value="new">{t.sidebar.newTools}</option>
          </select>
        </div>
      </div>

      <p className="fk-result-count">
        {t.toolsPage.showing} {shown.length} {t.toolsPage.of} {filtered.length} {t.toolsPage.tools}
        {!hasUsage && sortParam === "popular" ? ` · ${t.toolsPage.noUsageNote}` : null}
      </p>

      {filtered.length === 0 ? (
        favoritesOnly ? (
          <div className="fk-empty">
            <IconStarFilled size={30} />
            <strong>{t.toolsPage.noFavorites}</strong>
            <small>{t.toolsPage.noFavoritesHint}</small>
          </div>
        ) : (
          <div className="fk-empty">
            <IconAlert size={30} />
            <strong>{t.toolsPage.empty}</strong>
            <small>{t.toolsPage.emptyHint}</small>
            <button type="button" className="fk-btn fk-btn-quiet fk-btn-sm" onClick={() => { setQuery(""); pickCategory("all"); setFavoritesOnly(false); }}>
              {t.toolsPage.clearFilters}
            </button>
          </div>
        )
      ) : (
        <>
          <div className="fk-tools-grid">
            {shown.map((tool) => <ToolCard key={tool.slug} tool={tool} />)}
          </div>
          {visible < filtered.length ? (
            <div className="fk-load-more">
              <button type="button" className="fk-btn fk-btn-primary" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                {t.toolsPage.loadMore} ({filtered.length - visible})
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
