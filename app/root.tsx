import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLocation,
} from "react-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

import type { Route } from "./+types/root";
import "./app.css";
import { Toaster } from "./components/ui/sonner";
import { ErrorState } from "./features/error/components/error-state";
import { NotFound } from "./features/error/components/not-found";
import { getScrollRestorationKey } from "./lib/scroll-restoration";
import { pageMeta, SITE } from "./lib/seo";
import { isIndexableOrigin, resolveSiteOrigin } from "./lib/seo/origin.server";
import { splitLocalePath } from "./lib/i18n/locale";
import {
  featureGateMiddleware,
  featuresContext,
} from "./lib/server/features.server";
import { localeMiddleware } from "./lib/server/locale.server";

/**
 * Runs before every loader and action, in order: the page's language (from
 * /km, or a redirect there for a visitor who chose Khmer), then the feature
 * gate: pages of an area switched off in tk-admin answer 404 even when the URL
 * is typed directly.
 */
export const middleware: Route.MiddlewareFunction[] = [
  localeMiddleware,
  featureGateMiddleware,
];

/**
 * Publishes the SEO context every route's `meta` reads back out of `matches`.
 *
 * It lives on the root rather than in each `meta` because a `meta` function is
 * given only a pathname, and also runs in the browser -- neither the canonical
 * host nor the "is this deployment indexable" decision is knowable there.
 */
export function loader({ request, context }: Route.LoaderArgs) {
  const origin = resolveSiteOrigin(request);
  return {
    seo: { origin, indexable: isIndexableOrigin(origin) },
    // The snapshot the middleware read for this request, so the UI (menus,
    // filters) and the page loaders always agree on which areas are on.
    features: context.get(featuresContext),
  };
}

/**
 * Refetch on every navigation so the feature switches the UI reads match the
 * ones the middleware used for this request's loaders. It costs no extra
 * request (React Router fetches all loaders of a navigation in one) and no API
 * call (the middleware has already read the cached switches).
 */
export function shouldRevalidate() {
  return true;
}

/**
 * The fallback tag set, used by any route that does not export its own `meta`.
 *
 * React Router replaces rather than merges parent meta, so this is a safety net
 * for un-tagged routes, not a base layer -- a route that needs its own title
 * builds the whole set through `buildSeoMeta`.
 */
export function meta(args: Route.MetaArgs) {
  return pageMeta(args, {
    title: `${SITE.name} — ${SITE.tagline}`,
    bareTitle: true,
    description: SITE.description,
  });
}

export const links: Route.LinksFunction = () => [
  { rel: "icon", href: "/favicon.ico", sizes: "any" },
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap",
  },
];

export function Layout({ children }: { children: React.ReactNode }) {
  // The URL, not loader data: the Layout also renders error pages.
  const { locale } = splitLocalePath(useLocation().pathname);
  return (
    <html lang={locale}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body suppressHydrationWarning>
        {children}
        <ScrollRestoration getKey={getScrollRestorationKey} />
        <Scripts />
        <Toaster
          richColors
          theme="light"
          position="top-right"
          closeButton
          expand
        />
      </body>
    </html>
  );
}

export default function App() {
  const { locale } = splitLocalePath(useLocation().pathname);
  const { i18n } = useTranslation();

  // Moving between an English and a Khmer page without a reload.
  useEffect(() => {
    if (i18n.language !== locale) void i18n.changeLanguage(locale);
  }, [i18n, locale]);

  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  if (isRouteErrorResponse(error) && error.status === 404) {
    return <NotFound />;
  }

  const isRouteError = isRouteErrorResponse(error);
  const code = isRouteError ? `Error ${error.status}` : "Error";
  const detail = isRouteError ? error.statusText || undefined : undefined;
  const stack =
    import.meta.env.DEV && error instanceof Error ? error.stack : undefined;

  return (
    <ErrorState
      code={code}
      heading="It looks like something went wrong."
      lines={[
        detail ?? "Don't worry, our team is already on it.",
        "Please try refreshing the page or come back later.",
      ]}
    >
      {stack && (
        <pre className="mt-8 w-full overflow-x-auto rounded-xl bg-[#f4f6f9] p-4 text-left text-xs text-[#606060]">
          <code>{stack}</code>
        </pre>
      )}
    </ErrorState>
  );
}
