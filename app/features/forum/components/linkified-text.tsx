import { Fragment } from "react";

export type TextPart =
  | { type: "text"; value: string }
  | { type: "link"; value: string; href: string };

// Only these two schemes are ever turned into links. Anything else
// (javascript:, data:, vbscript:, mailto:, ...) is left as plain text.
// Apostrophes are allowed inside a URL (wiki/O'Reilly_Media); a trailing one
// is dropped by trimUrl like other closing punctuation.
const URL_CANDIDATE = /\bhttps?:\/\/[^\s<>"`]+/gi;
const TRAILING_PUNCTUATION = new Set([
  ".",
  ",",
  ";",
  ":",
  "!",
  "?",
  "'",
  '"',
  "*",
]);

/** Drop punctuation that ends a sentence rather than the URL, e.g. "see https://x.com/a." */
function trimUrl(candidate: string): string {
  let end = candidate.length;
  const skipPunctuation = () => {
    while (end > 0 && TRAILING_PUNCTUATION.has(candidate[end - 1])) end--;
  };
  skipPunctuation();

  // "(see https://x.com/a)" — keep a ")" only if it closes a "(" inside the URL.
  // Count once, then walk the end back, so a long run of ")" stays linear.
  let opens = 0;
  let closes = 0;
  for (let i = 0; i < end; i++) {
    if (candidate[i] === "(") opens++;
    else if (candidate[i] === ")") closes++;
  }
  while (end > 0 && candidate[end - 1] === ")" && closes > opens) {
    end--;
    closes--;
    skipPunctuation();
  }
  return candidate.slice(0, end);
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
