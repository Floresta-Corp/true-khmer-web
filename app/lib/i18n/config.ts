import i18next, { type i18n, type InitOptions } from "i18next";
import resourcesToBackend from "i18next-resources-to-backend";
import { initReactI18next } from "react-i18next";

import { DEFAULT_LOCALE, LOCALES, type Locale } from "./locale";

/**
 * The translation files: app/locales/common/<lang>.json for text used
 * everywhere, app/features/<feature>/locales/<lang>.json for each feature.
 * Bundled as separate chunks, loaded when a page first needs them.
 */
const FILES = import.meta.glob<Record<string, string>>(
  ["/app/locales/*/*.json", "/app/features/*/locales/*.json"],
  { import: "default" },
);

function fileFor(ns: string, lng: string) {
  return ns === "common"
    ? `/app/locales/common/${lng}.json`
    : `/app/features/${ns}/locales/${lng}.json`;
}

/** Every namespace that has a translation file. */
export const NAMESPACES = [
  // "/app/locales/common/en.json" and "/app/features/forum/locales/en.json"
  // both name the namespace in the fourth segment.
  ...new Set(Object.keys(FILES).map((file) => file.split("/")[3])),
];

async function loadNamespace(lng: string, ns: string) {
  const load = FILES[fileFor(ns, lng)];
  return load ? load() : {};
}

const OPTIONS: InitOptions = {
  supportedLngs: [...LOCALES],
  fallbackLng: DEFAULT_LOCALE,
  defaultNS: "common",
  // A key missing from a feature's file is looked up in common.
  fallbackNS: "common",
  // Keys are flat ("no_discussions_found"), and text may contain . and :.
  keySeparator: false,
  nsSeparator: false,
  // An empty Khmer cell means "not translated yet": show the English.
  returnEmptyString: false,
  interpolation: { escapeValue: false }, // React escapes already
  react: { useSuspense: true },
};

/**
 * An i18next instance for one language. `namespaces` are loaded before it
 * resolves; others load when a component asks for them.
 */
export async function createI18n(
  locale: Locale,
  namespaces: string[] = ["common"],
): Promise<i18n> {
  const instance = i18next.createInstance();
  await instance
    .use(initReactI18next)
    .use(resourcesToBackend(loadNamespace))
    .init({ ...OPTIONS, lng: locale, ns: namespaces });
  return instance;
}
