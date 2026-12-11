#!/usr/bin/env node
/**
 * Collects the user-facing English text in app/ so it can be translated, and
 * gives each text the key the code will use for it.
 *
 *   node scripts/i18n/extract.mjs            -> i18n/extract/en.json
 *
 * Reads the code with the TypeScript parser, not text search. A text counts
 * as user-facing when it is:
 *   - JSX text, with {simple expressions} turned into {{placeholders}};
 *   - a string in a JSX expression branch ({cond ? "A" : "B"});
 *   - a text-like JSX attribute (placeholder, title, aria-label, *Label...);
 *   - a text-like object property (label, title, description, error...);
 *   - a toast or zod validation message;
 *   - assigned to or returned for a text-like name (title, getStatusLabel...).
 *
 * Keys are "<namespace>.<slug>". The namespace is the feature folder
 * (forum, volunteer...); anything outside features, and any text used by 3+
 * features, goes to "common". The same English in one namespace shares a key.
 * Admin and the POC are left out: they stay English.
 */
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const APP = path.join(ROOT, "app");
const OUT_DIR = path.join(ROOT, "i18n/extract");

const EXCLUDED_DIRS = [
  "features/admin",
  "features/poc",
  "types",
  "api",
];

const TEXT_NAME =
  /^(label|title|subtitle|subTitle|description|heading|subheading|text|message|error|placeholder|caption|hint|tooltip|helperText|emptyText|emptyMessage|alt|legend|cta|body|summary|reason|note|question|answer|status(Label|Text))$|(Label|Text|Title|Message|Description|Placeholder|Heading|Copy|Caption|Hint|Error)$/;
const TEXT_ATTRIBUTE = /^(aria-label|aria-description|alt|title|placeholder)$/;
const TEXT_FUNCTION = /(label|title|text|message|copy|description|heading|subtitle)/i;
const TOAST = /^toast(\.(success|error|info|warning|message|loading))?$/;
const ZOD_MESSAGE_METHODS = new Set([
  "min", "max", "length", "email", "url", "regex", "nonempty", "refine",
  "startsWith", "endsWith", "includes", "gte", "lte", "gt", "lt", "int",
  "positive", "nonnegative", "uuid", "datetime",
]);
const ERROR_RESPONSE_CALLS = new Set(["errorActionResponse"]);

function listFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(APP, full);
    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.some((d) => rel === d || rel.startsWith(`${d}/`))) continue;
      out.push(...listFiles(full));
    } else if (/\.(tsx?|jsx?)$/.test(entry.name) && !/\.(test|spec|d)\.tsx?$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function namespaceOf(file) {
  const rel = path.relative(APP, file).split(path.sep);
  return rel[0] === "features" ? rel[1] : "common";
}

/** Placeholder name for an interpolated expression: its last identifier. */
function placeholderName(expr, used) {
  let node = expr;
  while (ts.isNonNullExpression(node) || ts.isParenthesizedExpression(node) || ts.isAsExpression(node)) {
    node = node.expression;
  }
  if (ts.isCallExpression(node)) {
    const arg = node.arguments[0];
    node = arg ?? node.expression;
  }
  let name = "value";
  if (ts.isIdentifier(node)) name = node.text;
  else if (ts.isPropertyAccessExpression(node) && node.name.text === "length") {
    name = `${nameOf(node.expression.name ?? node.expression)}Count`;
  } else if (ts.isPropertyAccessExpression(node)) name = node.name.text;
  else if (ts.isElementAccessExpression(node)) name = "value";
  name = name.replace(/^(get|format)/, "").replace(/^./, (c) => c.toLowerCase()) || "value";
  let unique = name;
  let n = 2;
  while (used.has(unique)) unique = `${name}${n++}`;
  used.add(unique);
  return `{{${unique}}}`;
}

function isSimpleExpression(expr) {
  let node = expr;
  while (ts.isNonNullExpression(node) || ts.isParenthesizedExpression(node) || ts.isAsExpression(node)) {
    node = node.expression;
  }
  return (
    ts.isIdentifier(node) ||
    ts.isPropertyAccessExpression(node) ||
    ts.isElementAccessExpression(node) ||
    (ts.isCallExpression(node) && !ts.isPropertyAccessExpression(node.expression)) ||
    (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) &&
      !["map", "filter", "join"].includes(node.expression.name.text))
  );
}

function templateToMessage(node) {
  if (ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  const used = new Set();
  let text = node.head.text;
  for (const span of node.templateSpans) {
    text += placeholderName(span.expression, used) + span.literal.text;
  }
  return text;
}

const ENTITIES = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’",
  lsquo: "‘", ldquo: "“", rdquo: "”", mdash: "—", ndash: "–",
  hellip: "…", copy: "©", middot: "·", bull: "•", rarr: "→",
};

function normalize(text) {
  return text
    .replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, name) =>
      name[0] === "#"
        ? String.fromCodePoint(parseInt(name.slice(name[1].toLowerCase() === "x" ? 2 : 1), name[1].toLowerCase() === "x" ? 16 : 10))
        : (ENTITIES[name] ?? m),
    )
    .replace(/\s+/g, " ")
    .trim();
}

function looksLikeUiText(raw) {
  const text = normalize(raw);
  const withoutPlaceholders = text.replace(/\{\{\w+\}\}/g, "");
  if (!/[A-Za-z]/.test(withoutPlaceholders)) return false;
  if (/^(https?:|mailto:|tel:|\/|#|\.\/|~\/|data:)/.test(text)) return false;
  if (/^[\w.-]+@[\w.-]+$/.test(text)) return false; // email address
  if (/^[YMDdHhmsAaZz,\s/:.\-[\]]+$/.test(text) && /[YMDHhms]{2}/.test(text)) return false; // date format
  if (!text.includes(" ")) {
    if (/^[a-z0-9]+([-_.:/][a-z0-9]+)+$/i.test(text)) return false; // kebab/snake/path
    if (/^[a-z]+[A-Z]\w*$/.test(text)) return false; // camelCase
    if (/^[A-Z0-9]+_[A-Z0-9_]+$/.test(text)) return false; // ENUM_VALUE
    if (/^[a-z]+$/.test(text) && text.length > 1 && !/^(or|and|of|to|by|in|at|on|for|from|with|vs|ago|left|more|less|per)$/.test(text)) {
      return false; // lowercase identifier ("recent", "volunteer")
    }
  }
  // A class list: every word is a utility class.
  const words = text.split(" ");
  if (words.length > 1 && words.every((w) => /^[a-z0-9:!\-[\]/.#%()]+$/.test(w)) && words.some((w) => /[-:]/.test(w))) {
    return false;
  }
  return true;
}

/** Strings a JSX expression can display: branches of ?:, &&, ||, ??. */
function collectBranchStrings(expr, add) {
  if (!expr) return;
  if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) add(expr.text, expr);
  else if (ts.isTemplateExpression(expr)) add(templateToMessage(expr), expr);
  else if (ts.isParenthesizedExpression(expr) || ts.isAsExpression(expr)) collectBranchStrings(expr.expression, add);
  else if (ts.isConditionalExpression(expr)) {
    collectBranchStrings(expr.whenTrue, add);
    collectBranchStrings(expr.whenFalse, add);
  } else if (
    ts.isBinaryExpression(expr) &&
    [ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken].includes(expr.operatorToken.kind)
  ) {
    if (expr.operatorToken.kind !== ts.SyntaxKind.AmpersandAmpersandToken) collectBranchStrings(expr.left, add);
    collectBranchStrings(expr.right, add);
  }
}

function nameOf(node) {
  if (!node) return "";
  if (ts.isIdentifier(node) || ts.isStringLiteral(node) || ts.isPrivateIdentifier(node)) return node.text;
  return "";
}

function enclosingFunctionName(node) {
  for (let p = node.parent; p; p = p.parent) {
    if (ts.isFunctionDeclaration(p) || ts.isMethodDeclaration(p)) return nameOf(p.name);
    if ((ts.isArrowFunction(p) || ts.isFunctionExpression(p)) && ts.isVariableDeclaration(p.parent)) {
      return nameOf(p.parent.name);
    }
  }
  return "";
}

const entries = [];

for (const file of listFiles(APP)) {
  const source = fs.readFileSync(file, "utf8");
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true,
    file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const rel = path.relative(ROOT, file);
  const seenNodes = new Set();

  const add = (text, node, kind) => {
    if (seenNodes.has(node)) return;
    seenNodes.add(node);
    const message = normalize(text);
    if (!looksLikeUiText(message)) return;
    const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
    entries.push({ ns: namespaceOf(file), en: message, location: `${rel}:${line + 1}`, kind });
  };

  /**
   * An inline element whose content is plain text stays in the sentence as
   * <tag>…</tag> (or <br/>), so "Read our <link>terms</link>" is one text.
   * Returns null when the element can't be inlined.
   */
  const INLINE_TAGS = /^(strong|b|em|i|u|span|a|small|code|mark|sup|sub|br|Link|NavLink)$/;
  const inlineMarkup = (el, used) => {
    const opening = ts.isJsxElement(el) ? el.openingElement : ts.isJsxSelfClosingElement(el) ? el : null;
    if (!opening) return null;
    const tag = opening.tagName.getText(sf);
    if (!INLINE_TAGS.test(tag)) return null;
    const name = /^(a|Link|NavLink)$/.test(tag) ? "link" : tag;
    if (ts.isJsxSelfClosingElement(el)) return name === "br" ? "<br/>" : null;
    let inner = "";
    for (const child of el.children) {
      if (ts.isJsxText(child)) inner += child.text;
      else if (ts.isJsxExpression(child) && child.expression && ts.isStringLiteral(child.expression)) inner += child.expression.text;
      else if (ts.isJsxExpression(child) && child.expression && isSimpleExpression(child.expression)) inner += placeholderName(child.expression, used);
      else if (ts.isJsxExpression(child) && !child.expression) continue;
      else return null;
    }
    if (!/[A-Za-z]/.test(inner)) return null;
    return `<${name}>${inner.replace(/\s+/g, " ").trim()}</${name}>`;
  };
  const inlined = new Set();

  /** JSX children: text and simple {expressions} form one message. */
  const visitJsxChildren = (children) => {
    let parts = [];
    let used = new Set();
    let firstNode = null;
    const flush = () => {
      const text = parts.join("");
      if (firstNode && normalize(text)) add(text, firstNode, "jsx");
      parts = [];
      used = new Set();
      firstNode = null;
    };
    for (const child of children) {
      if (ts.isJsxText(child)) {
        if (!child.text.trim() && !parts.length) continue;
        parts.push(child.text);
        firstNode ??= child;
      } else if (ts.isJsxExpression(child) && child.expression) {
        const expr = child.expression;
        if (ts.isStringLiteral(expr) && !/[A-Za-z]/.test(expr.text)) {
          parts.push(expr.text); // {" "}
        } else if (isSimpleExpression(expr) && parts.length) {
          parts.push(placeholderName(expr, used));
        } else if (isSimpleExpression(expr)) {
          // Leading value: keep it if text follows ("{count} answers").
          parts.push(placeholderName(expr, used));
          firstNode ??= child;
        } else {
          flush();
          collectBranchStrings(expr, (t, n) => add(t, n, "jsx-expression"));
        }
      } else {
        // Inline markup joins the sentence only when real text surrounds it.
        const hasText = children.some((c) => ts.isJsxText(c) && /[A-Za-z]/.test(c.text));
        const markup = hasText ? inlineMarkup(child, used) : null;
        if (markup) {
          const before = parts.join("");
          parts.push(markup === "<br/>" || /\s$/.test(before) || !before ? markup : markup);
          firstNode ??= child;
          inlined.add(child);
        } else {
          flush();
        }
      }
    }
    flush();
  };

  const visit = (node) => {
    if (inlined.has(node)) return; // already part of its parent's text
    if (ts.isJsxElement(node) || ts.isJsxFragment(node)) {
      visitJsxChildren(node.children);
    }

    if (ts.isJsxAttribute(node) && node.initializer) {
      const name = node.name.getText(sf);
      if (TEXT_ATTRIBUTE.test(name) || TEXT_NAME.test(name)) {
        const init = node.initializer;
        if (ts.isStringLiteral(init)) add(init.text, init, "attribute");
        else if (ts.isJsxExpression(init)) {
          collectBranchStrings(init.expression, (t, n) => add(t, n, "attribute"));
        }
      }
    }

    if (ts.isPropertyAssignment(node) && TEXT_NAME.test(nameOf(node.name))) {
      collectBranchStrings(node.initializer, (t, n) => add(t, n, "property"));
    }

    if (ts.isVariableDeclaration(node) && node.initializer && TEXT_NAME.test(nameOf(node.name))) {
      collectBranchStrings(node.initializer, (t, n) => add(t, n, "variable"));
    }

    if (ts.isReturnStatement(node) && node.expression && TEXT_FUNCTION.test(enclosingFunctionName(node))) {
      collectBranchStrings(node.expression, (t, n) => add(t, n, "return"));
    }

    if (ts.isCallExpression(node)) {
      const callee = node.expression.getText(sf);
      const method = ts.isPropertyAccessExpression(node.expression) ? node.expression.name.text : "";
      if (TOAST.test(callee) || ERROR_RESPONSE_CALLS.has(callee) || callee === "window.confirm" || callee === "confirm") {
        collectBranchStrings(node.arguments[0], (t, n) => add(t, n, "toast"));
      } else if (ZOD_MESSAGE_METHODS.has(method)) {
        for (const arg of node.arguments) {
          if (ts.isStringLiteral(arg)) add(arg.text, arg, "validation");
        }
      }
    }

    ts.forEachChild(node, visit);
  };
  visit(sf);
}

// Text used by 3+ namespaces is shared.
const namespacesByText = new Map();
for (const e of entries) {
  if (!namespacesByText.has(e.en)) namespacesByText.set(e.en, new Set());
  namespacesByText.get(e.en).add(e.ns);
}
for (const e of entries) {
  if (namespacesByText.get(e.en).size >= 3) e.ns = "common";
}

function slugOf(text) {
  const slug = text
    .replace(/\{\{(\w+)\}\}/g, " $1 ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .slice(0, 6)
    .join("_")
    .slice(0, 48)
    .replace(/_+$/, "");
  return slug || "text";
}

// One key per (namespace, English).
const messages = new Map();
const usedKeys = new Set();
for (const e of entries) {
  const id = `${e.ns}\u0000${e.en}`;
  let message = messages.get(id);
  if (!message) {
    let key = `${e.ns}.${slugOf(e.en)}`;
    let n = 2;
    while (usedKeys.has(key)) key = `${e.ns}.${slugOf(e.en)}_${n++}`;
    usedKeys.add(key);
    message = { key, ns: e.ns, en: e.en, kinds: new Set(), locations: [] };
    messages.set(id, message);
  }
  message.kinds.add(e.kind);
  message.locations.push(e.location);
}

const result = [...messages.values()]
  .sort((a, b) => a.ns.localeCompare(b.ns) || a.locations[0].localeCompare(b.locations[0], undefined, { numeric: true }))
  .map((m) => ({ ...m, kinds: [...m.kinds] }));

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, "en.json"), `${JSON.stringify(result, null, 2)}\n`);

const byNs = {};
for (const m of result) byNs[m.ns] = (byNs[m.ns] ?? 0) + 1;
console.log(`${result.length} texts, ${entries.length} uses`);
console.log(Object.entries(byNs).sort((a, b) => b[1] - a[1]).map(([ns, n]) => `${ns}: ${n}`).join("\n"));
