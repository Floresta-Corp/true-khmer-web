import { Fragment } from "react";

export type TextPart =
  | { type: "text"; value: string }
  | { type: "link"; value: string; href: string };

// Only these two schemes are ever turned into links. Anything else
// (javascript:, data:, vbscript:, mailto:, ...) is left as plain text.
const URL_CANDIDATE = /\bhttps?:\/\/[^\s<>"'`]+/gi;
const TRAILING_PUNCTUATION = /[.,;:!?'"*]+$/;

/** Drop punctuation that ends a sentence rather than the URL, e.g. "see https://x.com/a." */
function trimUrl(candidate: string): string {
  let url = candidate.replace(TRAILING_PUNCTUATION, "");
  // "(see https://x.com/a)" — keep a ")" only if it closes a "(" inside the URL.
  while (url.endsWith(")")) {
    const opens = url.split("(").length - 1;
    const closes = url.split(")").length - 1;
    if (closes <= opens) break;
    url = url.slice(0, -1).replace(TRAILING_PUNCTUATION, "");
  }
  return url;
}

function toSafeHref(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Splits user text into plain text and http(s) links. Nothing here builds
 * HTML: the parts are rendered as React text nodes and attributes, which React
 * escapes, so "<script>" or a quote in a URL stays inert text.
 */
export function splitLinks(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let cursor = 0;

  for (const match of text.matchAll(URL_CANDIDATE)) {
    const start = match.index;
    const url = trimUrl(match[0]);
    const href = toSafeHref(url);
    if (!href) continue;

    if (start > cursor) {
      parts.push({ type: "text", value: text.slice(cursor, start) });
    }
    parts.push({ type: "link", value: url, href });
    cursor = start + url.length;
  }

  if (cursor < text.length) {
    parts.push({ type: "text", value: text.slice(cursor) });
  }
  return parts;
}

export default function LinkifiedText({ text }: { text: string }) {
  return (
    <>
      {splitLinks(text).map((part, index) =>
        part.type === "link" ? (
          <a
            key={index}
            href={part.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(event) => event.stopPropagation()}
            className="break-all text-[#2f6fe4] underline-offset-2 hover:underline"
          >
            {part.value}
          </a>
        ) : (
          <Fragment key={index}>{part.value}</Fragment>
        ),
      )}
    </>
  );
}
