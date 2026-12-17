// FreeKit instant search dialog (Ctrl/Cmd + K) — filters the tool registry across
// all locales with full keyboard support.
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useFreeKit } from "../context";
import type { ToolItem } from "../types";
import { IconSearch, IconAlert } from "../Icons";

export function SearchDialog({ tools }: { tools: ToolItem[] }) {
  const { t, locale, closeSearch, dir } = useFreeKit();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tools.slice(0, 6);
    return tools.filter((tool) => {
      const haystack = [
        tool.name[locale], tool.name.en, tool.name.fa,
        tool.desc[locale], tool.desc.en, tool.desc.fa,
        tool.slug, t.categories.items[tool.category as keyof typeof t.categories.items]?.name ?? "",
      ].join(" ").toLowerCase();
      return haystack.includes(q);
    }).slice(0, 8);
  }, [query, tools, locale, t]);

  useEffect(() => { setCursor(0); }, [query]);

  function go(slug: string) {
    closeSearch();
    navigate(`/tools/${slug}`);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown") { event.preventDefault(); setCursor((c) => Math.min(c + 1, results.length - 1)); }
    else if (event.key === "ArrowUp") { event.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
    else if (event.key === "Enter" && results[cursor]) { event.preventDefault(); go(results[cursor].slug); }
  }

  return (
    <div className="fk-dialog-backdrop" onClick={(event) => { if (event.target === event.currentTarget) closeSearch(); }} role="presentation">
      <div className="fk-dialog" role="dialog" aria-modal="true" aria-label={t.search.label}>
        <div className="fk-dialog-head">
          <IconSearch size={18} />
          <input ref={inputRef} className="fk-dialog-input" value={query} placeholder={t.search.placeholder}
            onChange={(event) => setQuery(event.target.value)} onKeyDown={onKeyDown}
            aria-label={t.search.label} autoComplete="off" />
          <button type="button" className="fk-search-kbd" onClick={closeSearch}>Esc</button>
        </div>
        <div className="fk-dialog-list" role="listbox" dir={dir}>
          {results.length === 0 ? (
            <div className="fk-suggest-empty">
              <IconAlert size={26} />
              <strong>{t.search.empty}</strong>
              <small>{t.search.emptyHint}</small>
            </div>
          ) : (
            <>
              {query.trim() === "" ? <div className="fk-suggest-label">{t.search.quick}</div> : null}
              {results.map((tool, index) => (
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
            </>
          )}
        </div>
        <div className="fk-dialog-foot">
          <span>↑ ↓ · Enter</span>
          <span>{t.common.free} · {t.common.noSignup}</span>
        </div>
      </div>
    </div>
  );
}
