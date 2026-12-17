// FreeKit shell — providers, header, sidebar, drawer scrim, main and footer.
// Ctrl/Cmd+K opens the instant search dialog over the tool registry.
import { useEffect, type ReactNode } from "react";
import { useRouteLoaderData } from "react-router";
import { FreeKitProvider, useFreeKit } from "../context";
import { parseLocale, parseTheme, type FreeKitLocale, type FreeKitTheme } from "../locale";
import { FreeKitHeader } from "./Header";
import { FreeKitSidebar } from "./Sidebar";
import { FreeKitFooter } from "./Footer";
import { SearchDialog } from "./SearchDialog";
import { SettingsModal } from "./SettingsModal";
import type { ToolItem } from "../types";

interface RootFreeKitData { locale?: string; theme?: string }

export function FreeKitShell({ brand, tools, children }: { brand: string; tools: ToolItem[]; children: ReactNode }) {
  const rootData = (useRouteLoaderData("root") ?? {}) as RootFreeKitData;
  const initialLocale: FreeKitLocale = parseLocale(rootData.locale) ?? "en";
  const initialTheme: FreeKitTheme = parseTheme(rootData.theme) ?? "light";

  return (
    <FreeKitProvider initialLocale={initialLocale} initialTheme={initialTheme}>
      <ShellFrame brand={brand} tools={tools}>{children}</ShellFrame>
      <SearchDialogSlot tools={tools} />
      <SettingsSlot />
    </FreeKitProvider>
  );
}

function ShellFrame({ brand, tools, children }: { brand: string; tools: ToolItem[]; children: ReactNode }) {
  const { drawerOpen, collapsed, closeDrawer, openSearch } = useFreeKit();

  // Global Ctrl/Cmd+K shortcut.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && (event.key === "k" || event.key === "K")) {
        event.preventDefault();
        openSearch();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openSearch]);

  return (
    <div className="fk-shell" data-drawer={drawerOpen ? "1" : undefined} data-collapsed={collapsed ? "1" : undefined}>
      <a className="fk-skip" href="#fk-main">Skip to content</a>
      <FreeKitHeader brand={brand} />
      <div className="fk-body">
        <FreeKitSidebar toolsCount={tools.length} brand={brand} />
        <div className="fk-scrim" onClick={closeDrawer} role="presentation" />
        <main className="fk-main" id="fk-main">
          {children}
        </main>
      </div>
      <FreeKitFooter brand={brand} />
    </div>
  );
}

function SearchDialogSlot({ tools }: { tools: ToolItem[] }) {
  const { searchOpen } = useFreeKit();
  if (!searchOpen) return null;
  return <SearchDialog tools={tools} />;
}

function SettingsSlot() {
  const { settingsOpen } = useFreeKit();
  if (!settingsOpen) return null;
  return <SettingsModal />;
}
