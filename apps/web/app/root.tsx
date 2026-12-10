import type { LinksFunction } from "react-router";
import type { ReactNode } from "react";
import { Links, Meta, Outlet, isRouteErrorResponse, useRouteError } from "react-router";
import stylesheet from "./styles/app.css?url";

export const links: LinksFunction = () => [{ rel: "stylesheet", href: stylesheet }];

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#101827" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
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
