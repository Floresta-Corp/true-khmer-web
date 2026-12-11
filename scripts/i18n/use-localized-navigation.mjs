#!/usr/bin/env node
/**
 * Moves Link, NavLink, Navigate, useNavigate and useLocation imports from
 * "react-router" to "~/lib/i18n/navigation", so links keep the page's language.
 * Admin is left alone: it is English only. Prints the files it changed.
 *
 *   node scripts/i18n/use-localized-navigation.mjs
 */
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const APP = path.join(ROOT, "app");
const MOVED = new Set(["Link", "NavLink", "Navigate", "useNavigate", "useLocation"]);
const SKIP = [
  "features/admin/",
  "lib/i18n/",
  "root.tsx",
  "entry.client.tsx",
  "entry.server.tsx",
  "components/language-switcher.tsx",
  "routes/locale-layout.tsx",
];

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return files(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

const changed = [];
for (const file of files(APP)) {
  const rel = path.relative(APP, file);
  if (SKIP.some((skip) => rel === skip || rel.startsWith(skip))) continue;
  const source = fs.readFileSync(file, "utf8");
  if (!source.includes("react-router")) continue;

  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const edits = [];
  for (const stmt of sf.statements) {
    if (
      !ts.isImportDeclaration(stmt) ||
      stmt.moduleSpecifier.text !== "react-router" ||
      !stmt.importClause?.namedBindings ||
      !ts.isNamedImports(stmt.importClause.namedBindings) ||
      stmt.importClause.isTypeOnly
    ) {
      continue;
    }
    const specifiers = stmt.importClause.namedBindings.elements;
    const moved = specifiers.filter(
      (s) => !s.isTypeOnly && MOVED.has((s.propertyName ?? s.name).text),
    );
    if (moved.length === 0) continue;
    const kept = specifiers.filter((s) => !moved.includes(s));
    const text = (list) => list.map((s) => s.getText(sf)).join(", ");
    const replacement = [
      kept.length ? `import { ${text(kept)} } from "react-router";` : null,
      `import { ${text(moved)} } from "~/lib/i18n/navigation";`,
    ]
      .filter(Boolean)
      .join("\n");
    edits.push({ start: stmt.getStart(sf), end: stmt.getEnd(), replacement });
  }
  if (edits.length === 0) continue;

  let out = source;
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    out = out.slice(0, edit.start) + edit.replacement + out.slice(edit.end);
  }
  fs.writeFileSync(file, out);
  changed.push(path.relative(ROOT, file));
}

console.log(changed.join("\n"));
console.error(`${changed.length} files changed`);
