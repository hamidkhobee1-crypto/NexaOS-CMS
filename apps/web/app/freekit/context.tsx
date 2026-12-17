// FreeKit context — locale, theme, toasts and global UI state, initialized from the
// root loader (cookie-based SSR) and switched purely client-side. Universal rendering.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LOCALE_META, persistLocale, persistTheme, readStoredLocale, readStoredTheme, type FreeKitLocale, type FreeKitTheme } from "./locale";
import { dict, type FreeKitDictionary } from "./dictionary";
import { IconCheck } from "./Icons";

interface FreeKitContextValue {
  locale: FreeKitLocale;
  dir: "ltr" | "rtl";
  theme: FreeKitTheme;
  t: FreeKitDictionary;
  setLocale: (locale: FreeKitLocale) => void;
  setTheme: (theme: FreeKitTheme) => void;
  toast: (message: string) => void;
  searchOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;
  settingsOpen: boolean;
  openSettings: () => void;
  closeSettings: () => void;
  drawerOpen: boolean;
  toggleDrawer: () => void;
  closeDrawer: () => void;
  collapsed: boolean;
  toggleCollapsed: () => void;
}

const FreeKitContext = createContext<FreeKitContextValue | null>(null);

export function useFreeKit(): FreeKitContextValue {
  const value = useContext(FreeKitContext);
  if (!value) throw new Error("useFreeKit must be used inside FreeKitProvider");
  return value;
}

interface ToastItem { id: number; message: string }

export function FreeKitProvider({
  initialLocale,
  initialTheme,
  children,
}: {
  initialLocale: FreeKitLocale;
  initialTheme: FreeKitTheme;
  children: ReactNode;
}) {
  // localStorage wins over the cookie when they disagree (cookie mirrors state for SSR).
  const [locale, setLocaleState] = useState<FreeKitLocale>(() => readStoredLocale() ?? initialLocale);
  const [theme, setThemeState] = useState<FreeKitTheme>(() => readStoredTheme() ?? initialTheme);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof localStorage === "undefined") return false;
    try { return localStorage.getItem("fk_sidebar_collapsed") === "1"; } catch { return false; }
  });
  const toastSeq = useRef(0);

  useEffect(() => {
    const meta = LOCALE_META[locale];
    document.documentElement.lang = meta.htmlLang;
    document.documentElement.dir = meta.dir;
  }, [locale]);

  useEffect(() => {
    if (theme === "dark") document.documentElement.setAttribute("data-fk-theme", "dark");
    else document.documentElement.removeAttribute("data-fk-theme");
    const color = theme === "dark" ? "#0b1c17" : "#032d25";
    let tag = document.querySelector('meta[name="theme-color"]');
    if (!tag) {
      tag = document.createElement("meta");
      tag.setAttribute("name", "theme-color");
      document.head.appendChild(tag);
    }
    tag.setAttribute("content", color);
  }, [theme]);

  // Close the mobile drawer on route change is handled by the Shell; Escape closes dialogs here.
  useEffect(() => {
    if (!searchOpen && !settingsOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (searchOpen) setSearchOpen(false);
        if (settingsOpen) setSettingsOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchOpen, settingsOpen]);

  const toast = useCallback((message: string) => {
    const id = ++toastSeq.current;
    setToasts((items) => [...items.slice(-2), { id, message }]);
    setTimeout(() => setToasts((items) => items.filter((item) => item.id !== id)), 2600);
  }, []);

  const setLocale = useCallback((next: FreeKitLocale) => {
    setLocaleState((current) => {
      if (current !== next) persistLocale(next);
      return next;
    });
  }, []);

  const setTheme = useCallback((next: FreeKitTheme) => {
    setThemeState((current) => {
      if (current !== next) persistTheme(next);
      return next;
    });
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((current) => {
      const next = !current;
      try { localStorage.setItem("fk_sidebar_collapsed", next ? "1" : "0"); } catch { /* ignore */ }
      return next;
    });
  }, []);

  const openSearch = useCallback(() => setSearchOpen(true), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  const toggleDrawer = useCallback(() => setDrawerOpen((open) => !open), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const value = useMemo<FreeKitContextValue>(() => ({
    locale,
    dir: LOCALE_META[locale].dir,
    theme,
    t: dict(locale),
    setLocale,
    setTheme,
    toast,
    searchOpen,
    openSearch,
    closeSearch,
    settingsOpen,
    openSettings,
    closeSettings,
    drawerOpen,
    toggleDrawer,
    closeDrawer,
    collapsed,
    toggleCollapsed,
  }), [locale, theme, setLocale, setTheme, toast, searchOpen, openSearch, closeSearch, settingsOpen, openSettings, closeSettings, drawerOpen, toggleDrawer, closeDrawer, collapsed, toggleCollapsed]);

  return (
    <FreeKitContext.Provider value={value}>
      {children}
      <div className="fk-toast-region" role="status" aria-live="polite">
        {toasts.map((item) => (
          <div className="fk-toast" key={item.id}><IconCheck size={16} />{item.message}</div>
        ))}
      </div>
    </FreeKitContext.Provider>
  );
}
