import { redirect } from "react-router";

import { isLocale, localizePath } from "~/lib/i18n/locale";
import { localeCookie } from "~/lib/server/locale.server";

import type { Route } from "./+types/api.locale";

/**
 * The language switcher posts here: remembers the choice, then shows the same
 * page in that language. `redirectTo` is the current path in any language.
 */
export async function action({ request }: Route.ActionArgs) {
  const form = await request.formData();
  const locale = form.get("locale");
  const redirectTo = String(form.get("redirectTo") ?? "/");
  if (!isLocale(locale)) {
    throw new Response("Unknown language", { status: 400 });
  }

  const destination = localizePath(sameSitePath(redirectTo), locale);
  return redirect(isSameSite(destination) ? destination : "/", {
    headers: { "Set-Cookie": await localeCookie.serialize(locale) },
  });
}

const PROBE_ORIGIN = "http://local.invalid";

// "/.//x" resolves to "//x", which a browser reads as another site.
function isSameSite(path: string) {
  return /^\/(?![/\\])/.test(path);
}

/**
 * Only a path on this site: never an open redirect. Browsers drop tabs and
 * newlines and read "\" as "/", so "/\t/x" or "/\x" would leave the site;
 * resolving the URL the way a browser does catches all of those.
 */
function sameSitePath(redirectTo: string) {
  if (!redirectTo.startsWith("/")) return "/";
  try {
    const url = new URL(redirectTo, PROBE_ORIGIN);
    const path = url.pathname + url.search + url.hash;
    return url.origin === PROBE_ORIGIN && isSameSite(path) ? path : "/";
  } catch {
    return "/";
  }
}

export function loader() {
  return redirect("/");
}
