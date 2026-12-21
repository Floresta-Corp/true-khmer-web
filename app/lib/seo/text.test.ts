import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { stripHtml } from "./text";

describe("stripHtml", () => {
  test("decodes numeric references", () => {
    assert.equal(stripHtml("<p>&#6016;&#x1780;</p>"), "កក");
  });

  test("shows out-of-range numeric references as U+FFFD instead of throwing", () => {
    assert.equal(
      stripHtml("<p>a&#1114112;b&#x110000;c</p>"),
      "a\uFFFDb\uFFFDc",
    );
  });
});
