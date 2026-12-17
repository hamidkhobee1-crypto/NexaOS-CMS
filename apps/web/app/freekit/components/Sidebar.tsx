// FreeKit sidebar — vertical navigation with collapsible desktop rail + mobile drawer.
import { Link, useLocation, useSearchParams } from "react-router";
import { useFreeKit } from "../context";
import { IconBook, IconChevronRight, IconFlame, IconGear, IconGrid, IconHome, IconLifeBuoy, IconLock, IconSparkles, IconTrending } from "../Icons";

export function FreeKitSidebar({ toolsCount, brand }: { toolsCount: number; brand: string }) {
  const { t, drawerOpen, closeDrawer, collapsed, toggleCollapsed, openSettings } = useFreeKit();
  const location = useLocation();
  const [params] = useSearchParams();
  const sort = params.get("sort");
  const isTools = location.pathname === "/tools" || location.pathname.startsWith("/tools/") || location.pathname.startsWith("/categories/");

  const activeFor = (item: "home" | "tools" | "popular" | "trending" | "new" | "guides" | "help"): boolean => {
    switch (item) {
      case "home": return location.pathname === "/";
      case "tools": return isTools && !sort;
      case "popular": return isTools && sort === "popular";
      case "trending": return isTools && sort === "trending";
      case "new": return isTools && sort === "new";
      case "guides": return location.pathname.startsWith("/guides");
      case "help": return location.pathname.startsWith("/contact");
      default: return false;
    }
  };

  const items = [
    { key: "home", to: "/", icon: IconHome, label: t.sidebar.dashboard },
    { key: "tools", to: "/tools", icon: IconGrid, label: t.sidebar.allTools, count: toolsCount },
    { key: "popular", to: "/tools?sort=popular", icon: IconFlame, label: t.sidebar.popular },
    { key: "trending", to: "/tools?sort=trending", icon: IconTrending, label: t.sidebar.trending },
    { key: "new", to: "/tools?sort=new", icon: IconSparkles, label: t.sidebar.newTools },
    { key: "guides", to: "/guides", icon: IconBook, label: t.sidebar.guides },
    { key: "help", to: "/contact", icon: IconLifeBuoy, label: t.sidebar.help },
  ] as const;

  return (
    <aside className="fk-sidebar" aria-label="Sidebar">
      <div className="fk-side-label">{brand} · {t.common.tools.toUpperCase()}</div>
      <nav aria-label="Sidebar">
        {items.map((item) => (
          <Link className="fk-side-item" key={item.key} data-active={activeFor(item.key)}
            to={item.to} aria-current={activeFor(item.key) ? "page" : undefined} onClick={closeDrawer}>
            <span className="fk-side-ico"><item.icon size={19} /></span>
            <span>{item.label}</span>
            {"count" in item && item.count ? <span className="fk-side-count">{item.count}</span> : null}
          </Link>
        ))}
        <button type="button" className="fk-side-item" data-active={false} onClick={() => { openSettings(); closeDrawer(); }}>
          <span className="fk-side-ico"><IconGear size={19} /></span>
          <span>{t.sidebar.settings}</span>
        </button>
      </nav>
      <div className="fk-side-foot">
        <div className="fk-side-free">
          <IconLock size={22} />
          <div>
            <strong>{t.sidebar.freeBadge}</strong>
            <small>{t.sidebar.freeBadgeSub}</small>
          </div>
        </div>
        <button type="button" className="fk-side-collapse" onClick={toggleCollapsed} aria-label={collapsed ? t.sidebar.expand : t.sidebar.collapse}>
          <IconChevronRight size={15} className="fk-flip" />
          <span>{t.sidebar.collapse}</span>
        </button>
      </div>
    </aside>
  );
}
