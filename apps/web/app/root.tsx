import type { LinksFunction } from "react-router";
import type { ReactNode } from "react";
import { Links, Meta, Outlet, Scripts, isRouteErrorResponse, useRouteLoaderData, useRouteError } from "react-router";
import stylesheet from "./styles/app.css?url";
import freekitStylesheet from "./styles/freekit.css?url";
import { isFreeKitInteractivePath } from "../../../packages/security/src/headers";
import { readCookie } from "../../../packages/security/src/http";
import { LOCALE_COOKIE, THEME_COOKIE, parseLocale, parseTheme, LOCALE_META } from "./freekit/locale";

export const links: LinksFunction = () => [
  { rel: "stylesheet", href: stylesheet },
  { rel: "stylesheet", href: freekitStylesheet },
];

// Root loader: resolves the FreeKit locale/theme cookies for the public hub pages so
// the document ships the correct lang, direction and theme on the first paint.
// CMS routes (admin, login, shop, public pages) keep the original fa/RTL document.
export async function loader({ request }: { request: Request }): Promise<{
  freekit: boolean; locale: "en" | "fa" | "ar" | "es"; lang: string; dir: "ltr" | "rtl"; theme: "light" | "dark";
}> {
  try {
    const path = new URL(request.url).pathname;
    if (!isFreeKitInteractivePath(path)) {
      return { freekit: false, locale: "fa", lang: "fa", dir: "rtl", theme: "light" };
    }
    const locale = parseLocale(readCookie(request, LOCALE_COOKIE)) ?? "en";
    const theme = parseTheme(readCookie(request, THEME_COOKIE)) ?? "light";
    return { freekit: true, locale, lang: LOCALE_META[locale].htmlLang, dir: LOCALE_META[locale].dir, theme };
  } catch {
    return { freekit: false, locale: "fa", lang: "fa", dir: "rtl", theme: "light" };
  }
}

export function Layout({ children }: { children: ReactNode }) {
  const data = useRouteLoaderData<typeof loader>("root");
  const lang = data?.lang ?? "fa";
  const dir = data?.dir ?? "rtl";
  const dark = data?.theme === "dark";
  return (
    <html lang={lang} dir={dir} data-fk-theme={dark ? "dark" : undefined}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content={dark ? "#0b1c17" : "#032d25"} />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        {/* Hydration bundle only on FreeKit hub pages, which ship interactive client UI.
            CMS routes (admin, login, shop, public pages) stay genuinely zero-JavaScript,
            matching the strict CSP baseline. */}
        {data?.freekit ? <Scripts /> : null}
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} — ${error.statusText || "درخواست نامعتبر"}`
    : "خطای غیرمنتظره‌ای رخ داده است.";
  return (
    <main className="error-shell">
      <section className="panel error-panel">
        <div className="brand-mark">N</div>
        <h1>امکان تکمیل درخواست وجود ندارد</h1>
        <p>{message}</p>
        <a className="button button-primary" href="/">بازگشت به صفحه اصلی</a>
        <p className="creator">Created by Dr.Hamid</p>
      </section>
    </main>
  );
}
