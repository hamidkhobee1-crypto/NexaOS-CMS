// FreeKit top header — brand, primary nav with dropdowns, language + theme controls.
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { useFreeKit } from "../context";
import { FREEKIT_LOCALES, LOCALE_META, type FreeKitLocale } from "../locale";
import { categoriesWithTools } from "../catalog";
import { FreeKitLogo, IconChevronDown, IconGrid, IconGlobe, IconMenu, IconMoon, IconSun, IconWrench, IconFlame, IconSparkles } from "../Icons";

export function FreeKitHeader({ brand }: { brand: string }) {
  const { t, locale, setLocale, theme, setTheme, toast, toggleDrawer, closeDrawer, drawerOpen } = useFreeKit();
  const location = useLocation();
  const [toolsOpen, setToolsOpen] = useState(false);
  const [catsOpen, setCatsOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const wrapRef = useRef<HTMLElement | null>(null);

  useEffect(() => { closeDrawer(); }, [location.pathname, location.search, closeDrawer]);

  useEffect(() => {
    function onDocClick(event: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setToolsOpen(false); setCatsOpen(false); setLangOpen(false);
      }
    }
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  const isActive = (path: string) => (path === "/" ? location.pathname === "/" : location.pathname.startsWith(path));

  function pickLocale(next: FreeKitLocale) {
    setLocale(next);
    setLangOpen(false);
    toast(t.toast.language);
  }

  const catKeys = categoriesWithTools();
  const closeMenus = () => { setToolsOpen(false); setCatsOpen(false); setLangOpen(false); };

  return (
    <header className="fk-header" ref={wrapRef as React.RefObject<HTMLElement>}>
      <div className="fk-header-inner">
        <button type="button" className="fk-ico-btn fk-burger" aria-label={t.nav.openMenu} aria-expanded={drawerOpen} onClick={toggleDrawer}>
          <IconMenu size={20} />
        </button>
        <Link className="fk-brand" to="/" aria-label="FreeKit">
          <FreeKitLogo />
          <span>{brand}<span className="fk-brand-sub">{t.common.free} · {t.common.secure} · {t.common.inBrowser}</span></span>
        </Link>
        <div className="fk-header-spacer" />
        <nav className="fk-nav" aria-label="Primary">
          <Link className="fk-nav-link" data-active={isActive("/")} to="/">{t.nav.home}</Link>
          <div className="fk-dd-wrap">
            <button type="button" className="fk-nav-btn" data-active={isActive("/tools")} aria-expanded={toolsOpen}
              onClick={() => { setToolsOpen((v) => !v); setCatsOpen(false); setLangOpen(false); }}>
              <IconWrench size={16} /> {t.nav.tools} <IconChevronDown size={13} className="fk-nav-caret" />
            </button>
            {toolsOpen ? (
              <div className="fk-dd" role="menu">
                <Link className="fk-dd-item" role="menuitem" to="/tools" onClick={closeMenus}><span className="fk-dd-ico"><IconGrid size={16} /></span>{t.nav.toolsAll}</Link>
                <Link className="fk-dd-item" role="menuitem" to="/tools?sort=popular" onClick={closeMenus}><span className="fk-dd-ico"><IconFlame size={16} /></span>{t.nav.toolsPopular}</Link>
                <Link className="fk-dd-item" role="menuitem" to="/tools?sort=new" onClick={closeMenus}><span className="fk-dd-ico"><IconSparkles size={16} /></span>{t.nav.toolsNew}</Link>
              </div>
            ) : null}
          </div>
          <div className="fk-dd-wrap">
            <button type="button" className="fk-nav-btn" data-active={isActive("/categories")} aria-expanded={catsOpen}
              onClick={() => { setCatsOpen((v) => !v); setToolsOpen(false); setLangOpen(false); }}>
              {t.nav.categories} <IconChevronDown size={13} className="fk-nav-caret" />
            </button>
            {catsOpen ? (
              <div className="fk-dd" role="menu">
                {catKeys.map((key) => (
                  <Link className="fk-dd-item" role="menuitem" key={key} to={`/categories/${key}`} onClick={closeMenus}>
                    <span className={`fk-cat-dot fk-cat-${key}`} aria-hidden="true" />
                    {t.categories.items[key].name}
                  </Link>
                ))}
                <div className="fk-dd-sep" />
                <Link className="fk-dd-item" role="menuitem" to="/tools" onClick={closeMenus}><span className="fk-dd-ico"><IconGrid size={16} /></span>{t.nav.toolsAll}</Link>
              </div>
            ) : null}
          </div>
          <Link className="fk-nav-link" data-active={isActive("/guides")} to="/guides">{t.nav.guides}</Link>
          <Link className="fk-nav-link" data-active={isActive("/about")} to="/about">{t.nav.about}</Link>
          <Link className="fk-nav-link" data-active={isActive("/contact")} to="/contact">{t.nav.contact}</Link>
        </nav>
        <div className="fk-header-actions">
          <div className="fk-dd-wrap">
            <button type="button" className="fk-ico-btn fk-lang-btn" aria-haspopup="menu" aria-expanded={langOpen}
              onClick={() => { setLangOpen((v) => !v); setToolsOpen(false); setCatsOpen(false); }}>
              <IconGlobe size={16} /> {LOCALE_META[locale].short}
            </button>
            {langOpen ? (
              <div className="fk-dd fk-dd-end" role="menu">
                {FREEKIT_LOCALES.map((key) => (
                  <button type="button" role="menuitemradio" aria-checked={key === locale} className="fk-dd-item" key={key} onClick={() => pickLocale(key)}>
                    <span className="fk-dd-ico">{key === locale ? <CheckMark /> : null}</span>
                    {LOCALE_META[key].label}
                    <small>{LOCALE_META[key].short}</small>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <button type="button" className="fk-ico-btn" aria-label={theme === "dark" ? t.settings.light : t.settings.dark}
            onClick={() => { setTheme(theme === "dark" ? "light" : "dark"); toast(t.toast.theme); }}>
            {theme === "dark" ? <IconSun size={18} /> : <IconMoon size={18} />}
          </button>
        </div>
      </div>
    </header>
  );
}

function CheckMark() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
      <path d="M4.5 12.5l5 5 10-11" />
    </svg>
  );
}
