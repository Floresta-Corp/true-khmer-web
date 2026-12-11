/**
 * Which language a URL is in, and how to write a path in a language.
 *
 * English is the default and lives at today's URLs; Khmer pages are the same
 * pages under /km. The prefix is the source of truth for a page's language:
 * the cookie only remembers the visitor's choice (see locale.server.ts).
 */

export const LOCALES = ["en", "km"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** Remembers the language the visitor picked in the switcher. */
export const LOCALE_COOKIE = "tk_lang";

export const LOCALE_LABELS: Record<Locale, string> = {
  en: "English",
  km: "ខ្មែរ",
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && LOCALES.includes(value as Locale);
}

/**
 * Paths that exist once, in no language: data endpoints, admin, files.
 * A link to one never gets a prefix.
 */
const UNLOCALIZED =
  /^\/(api|tk-admin|logout|robots\.txt|sitemap[\w-]*\.xml)(\/|$|\?|#)/;

export function isLocalizablePath(path: string) {
  return (
    path.startsWith("/") && !path.startsWith("//") && !UNLOCALIZED.test(path)
  );
}

/** "/km/forum" -> { locale: "km", pathname: "/forum" }; "/forum" -> en. */
export function splitLocalePath(pathname: string): {
  locale: Locale;
  pathname: string;
} {
  const match = /^\/(km)(?=\/|$)(.*)$/.exec(pathname);
  if (!match) return { locale: DEFAULT_LOCALE, pathname };
  return { locale: match[1] as Locale, pathname: match[2] || "/" };
}

/**
 * The same path in a language: "/forum?x=1" in km -> "/km/forum?x=1".
 * Leaves relative links, other sites and unlocalized paths alone, and is safe
 * to call on a path that already has a prefix.
 */
export function localizePath(path: string, locale: Locale): string {
  if (!isLocalizablePath(path)) return path;
  const [, pathPart = path, rest = ""] = /^([^?#]*)(.*)$/.exec(path) ?? [];
  const bare = splitLocalePath(pathPart).pathname;
  if (locale === DEFAULT_LOCALE) return `${bare}${rest}`;
  return `${bare === "/" ? `/${locale}` : `/${locale}${bare}`}${rest}`;
}
