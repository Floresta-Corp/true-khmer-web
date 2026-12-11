import {
  createContext,
  createCookie,
  redirect,
  type MiddlewareFunction,
} from "react-router";

import {
  DEFAULT_LOCALE,
  isLocalizablePath,
  isLocale,
  LOCALE_COOKIE,
  localizePath,
  splitLocalePath,
  type Locale,
} from "~/lib/i18n/locale";

/** The page's language, from its URL. */
export const localeContext = createContext<Locale>(DEFAULT_LOCALE);

/** The language picked in the switcher. Not secret, so readable and unsigned. */
export const localeCookie = createCookie(LOCALE_COOKIE, {
  path: "/",
  sameSite: "lax",
  maxAge: 60 * 60 * 24 * 365,
});

export async function getPreferredLocale(request: Request) {
  const value = await localeCookie.parse(request.headers.get("Cookie"));
  return isLocale(value) ? value : null;
}

/** A browser opening a page, as opposed to a data request or a fetcher. */
function isDocumentRequest(request: Request) {
  const dest = request.headers.get("Sec-Fetch-Dest");
  if (dest) return dest === "document";
  return (request.headers.get("Accept") ?? "").includes("text/html");
}

/**
 * Runs first. Puts the page's language in context, and sends a visitor who
 * chose Khmer to the Khmer version when they open an English URL, e.g. from a
 * bookmark or a shared link. Only whole-page loads are redirected: a data
 * request mid-navigation keeps the URL it asked for.
 */
export const localeMiddleware: MiddlewareFunction<Response> = async (
  { request, context },
  next,
) => {
  const url = new URL(request.url);
  const { locale, pathname } = splitLocalePath(url.pathname);
  context.set(localeContext, locale);

  if (
    locale === DEFAULT_LOCALE &&
    request.method === "GET" &&
    isLocalizablePath(pathname) &&
    isDocumentRequest(request)
  ) {
    const preferred = await getPreferredLocale(request);
    if (preferred && preferred !== DEFAULT_LOCALE) {
      throw redirect(localizePath(`${pathname}${url.search}`, preferred));
    }
  }

  return next();
};
