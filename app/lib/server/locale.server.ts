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
 *
 * On a Khmer page it also keeps loaders' and actions' redirects in Khmer:
 * they are written with English paths (redirect("/login")), and React Router
 * hands them to middleware as plain 3xx responses for page loads and data
 * requests alike, before encoding them.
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

  const response = await next();
  return locale === DEFAULT_LOCALE
    ? response
    : localizeRedirect(response, locale);
};

function localizeRedirect(response: Response, locale: Locale) {
  const location = response.headers.get("Location");
  if (
    response.status < 300 ||
    response.status >= 400 ||
    !location ||
    !isLocalizablePath(location)
  ) {
    return response;
  }
  const headers = new Headers(response.headers);
  headers.set("Location", localizePath(location, locale));
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
