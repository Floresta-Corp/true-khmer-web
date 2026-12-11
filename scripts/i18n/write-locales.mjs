#!/usr/bin/env node
/**
 * Writes the English translation files from the extracted text, and an empty
 * Khmer file next to each one that doesn't have one yet.
 *
 *   node scripts/i18n/write-locales.mjs
 *
 * common  -> app/locales/common/{en,km}.json
 * <feature> -> app/features/<feature>/locales/{en,km}.json
 *
 * English is rewritten from i18n/extract/en.json, keeping any key already in
 * the file (keys added by hand since). Khmer is never overwritten here: it
 * comes from the team's spreadsheet via import-sheet.py.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const extract = JSON.parse(fs.readFileSync(path.join(ROOT, "i18n/extract/en.json"), "utf8"));

export function localeFile(ns, lng) {
  const dir = ns === "common" ? "app/locales/common" : `app/features/${ns}/locales`;
  return path.join(ROOT, dir, `${lng}.json`);
}

function readJson(file) {
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const sorted = Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(file, `${JSON.stringify(sorted, null, 2)}\n`);
}

const byNamespace = new Map();
for (const { key, ns, en } of extract) {
  if (!byNamespace.has(ns)) byNamespace.set(ns, {});
  byNamespace.get(ns)[key.slice(ns.length + 1)] = en;
}

for (const [ns, messages] of byNamespace) {
  const enFile = localeFile(ns, "en");
  writeJson(enFile, { ...readJson(enFile), ...messages });
  const kmFile = localeFile(ns, "km");
  if (!fs.existsSync(kmFile)) writeJson(kmFile, {});
  console.log(`${path.relative(ROOT, enFile)}: ${Object.keys(messages).length} keys`);
}
