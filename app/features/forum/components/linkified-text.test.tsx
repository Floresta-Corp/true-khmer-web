import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import LinkifiedText, { splitLinks } from "./linkified-text";

const render = (text: string) =>
  renderToStaticMarkup(<LinkifiedText text={text} />);

const LINK_ATTRS =
  'target="_blank" rel="noopener noreferrer" class="break-all text-[#2f6fe4] underline-offset-2 hover:underline"';

describe("LinkifiedText", () => {
  test("links http and https URLs in a new tab without an opener", () => {
    assert.equal(
      render("Docs: https://truekhmer.com/forum and http://example.org"),
      `Docs: <a href="https://truekhmer.com/forum" ${LINK_ATTRS}>https://truekhmer.com/forum</a>` +
        ` and <a href="http://example.org/" ${LINK_ATTRS}>http://example.org</a>`,
    );
  });

  test("leaves a javascript: URL as plain text", () => {
    assert.equal(
      render("click javascript:alert(document.cookie) now"),
      "click javascript:alert(document.cookie) now",
    );
  });

  test("leaves data:, vbscript: and other schemes as plain text", () => {
    for (const text of [
      "data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==",
      "vbscript:msgbox(1)",
      "ftp://files.example.org/x",
      "mailto:someone@example.org",
      "xhttps://example.org",
    ]) {
      assert.ok(!render(text).includes("<a"), text);
    }
  });

  test("escapes HTML around and inside links", () => {
    const html = render(
      '<script>alert(1)</script> https://x.org/?q="><img src=x onerror=alert(1)>',
    );
    assert.ok(!html.includes("<script>"));
    assert.ok(!html.includes("<img"));
    assert.ok(html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
    // The quote and "<" end the URL, so the attribute can't be broken out of.
    assert.ok(html.includes('href="https://x.org/?q="'));
    assert.ok(html.includes("&lt;img src=x onerror=alert(1)&gt;"));
  });

  test("a javascript: payload after an https URL stays text", () => {
    const html = render("https://ok.org javascript:alert(1)");
    assert.equal(html.match(/<a /g)?.length, 1);
    assert.ok(html.includes('href="https://ok.org/"'));
    assert.ok(html.endsWith("</a> javascript:alert(1)"));
  });
});

describe("splitLinks", () => {
  test("keeps sentence punctuation and closing brackets out of the link", () => {
    assert.deepEqual(splitLinks("See https://a.org/x. Or (https://b.org/y)!"), [
      { type: "text", value: "See " },
      { type: "link", value: "https://a.org/x", href: "https://a.org/x" },
      { type: "text", value: ". Or (" },
      { type: "link", value: "https://b.org/y", href: "https://b.org/y" },
      { type: "text", value: ")!" },
    ]);
  });

  test("keeps balanced brackets that belong to the URL", () => {
    const url = "https://en.wikipedia.org/wiki/Angkor_(city)";
    assert.deepEqual(splitLinks(url), [
      { type: "link", value: url, href: url },
    ]);
  });

  test("keeps an apostrophe inside the URL but drops quotes around it", () => {
    const url = "https://en.wikipedia.org/wiki/O'Reilly_Media";
    assert.deepEqual(splitLinks(url), [
      { type: "link", value: url, href: url },
    ]);
    assert.deepEqual(splitLinks("'https://a.org/x', ok"), [
      { type: "text", value: "'" },
      { type: "link", value: "https://a.org/x", href: "https://a.org/x" },
      { type: "text", value: "', ok" },
    ]);
  });

  test("trims a long run of closing brackets quickly", () => {
    const text = "https://example.org/" + ")".repeat(5000);
    const started = performance.now();
    const parts = splitLinks(text);
    assert.ok(performance.now() - started < 50);
    assert.deepEqual(parts[0], {
      type: "link",
      value: "https://example.org/",
      href: "https://example.org/",
    });
    assert.equal(parts[1].value, ")".repeat(5000));
  });

  test("returns the text untouched when there is no link", () => {
    assert.deepEqual(splitLinks("no links here"), [
      { type: "text", value: "no links here" },
    ]);
    assert.deepEqual(splitLinks(""), []);
  });
});
