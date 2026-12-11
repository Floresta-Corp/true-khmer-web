#!/usr/bin/env node
/**
 * Moves Link, NavLink, Navigate, useNavigate, useLocation and useNavigation imports from
 * "react-router" to "~/lib/i18n/navigation", so links keep the page's language.
 * Admin is left alone: it is English only. Prints the files it changed.
 *
 *   node scripts/i18n/use-localized-navigation.mjs
 */
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const ROOT = path.resolve(
  path.dirname(new URL(import.meta.url).pathname),
  "../..",
);
const APP = path.join(ROOT, "app");
const MOVED = new Set([
  "Link",
  "NavLink",
  "Navigate",
  "useNavigate",
  "useLocation",
  "useNavigation",
]);
const TARGET = "~/lib/i18n/navigation";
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
  const isNamedImport = (stmt, from) =>
    ts.isImportDeclaration(stmt) &&
    stmt.moduleSpecifier.text === from &&
    stmt.importClause?.namedBindings &&
    ts.isNamedImports(stmt.importClause.namedBindings) &&
    !stmt.importClause.isTypeOnly;
  // Moved names join an existing import from TARGET rather than a second one.
  const existing = sf.statements.find((stmt) => isNamedImport(stmt, TARGET));
  const edits = [];
  const movedAll = [];
  for (const stmt of sf.statements) {
    if (!isNamedImport(stmt, "react-router")) continue;
    const specifiers = stmt.importClause.namedBindings.elements;
    const moved = specifiers.filter(
      (s) => !s.isTypeOnly && MOVED.has((s.propertyName ?? s.name).text),
    );
    if (moved.length === 0) continue;
    const kept = specifiers.filter((s) => !moved.includes(s));
    const text = (list) => list.map((s) => s.getText(sf)).join(", ");
    movedAll.push(...moved.map((s) => s.getText(sf)));
    const replacement = [
      kept.length ? `import { ${text(kept)} } from "react-router";` : null,
      existing ? null : `import { ${text(moved)} } from "${TARGET}";`,
    ]
      .filter(Boolean)
      .join("\n");
    edits.push({ start: stmt.getStart(sf), end: stmt.getEnd(), replacement });
  }
  if (edits.length === 0) continue;
  if (existing) {
    const names = [
      ...existing.importClause.namedBindings.elements.map((s) => s.getText(sf)),
      ...movedAll,
    ];
    edits.push({
      start: existing.getStart(sf),
      end: existing.getEnd(),
      replacement: `import { ${names.join(", ")} } from "${TARGET}";`,
    });
  }

  let out = source;
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    out = out.slice(0, edit.start) + edit.replacement + out.slice(edit.end);
  }
  fs.writeFileSync(file, out);
  changed.push(path.relative(ROOT, file));
}

console.log(changed.join("\n"));
console.error(`${changed.length} files changed`);
