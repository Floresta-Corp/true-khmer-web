import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { countWords, readingMinutes } from "./reading-time";

describe("countWords", () => {
  test("splits Khmer, which has no spaces between words", () => {
    // ហើយ | កូនខ្មែរ | នៅ | ក្រៅប្រទេស
    assert.equal(countWords("ហើយកូនខ្មែរនៅក្រៅប្រទេស"), 4);
  });

  test("counts Latin words and ignores punctuation", () => {
    assert.equal(countWords("Hello, Khmer world!"), 3);
  });
});

describe("readingMinutes", () => {
  test("reads at least one minute for a short or empty story", () => {
    assert.equal(readingMinutes(""), 1);
    assert.equal(readingMinutes(null), 1);
    assert.equal(readingMinutes("<p>Short.</p>"), 1);
  });

  test("ignores markup and rounds to the nearest minute", () => {
    const html = `<p>${"word ".repeat(1000)}</p><h2>${"more ".repeat(100)}</h2>`;
    assert.equal(readingMinutes(html), 6);
  });
});
