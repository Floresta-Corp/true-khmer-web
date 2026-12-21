import assert from "node:assert/strict";
import { test } from "node:test";
import { countText, pluralWord } from "./plural";

test("uses the singular only for exactly one", () => {
  assert.equal(countText(1, "point"), "1 point");
  assert.equal(countText(2, "point"), "2 points");
  assert.equal(countText(0, "discussion"), "0 discussions");
  assert.equal(countText(1, "discussion"), "1 discussion");
  assert.equal(countText(1500, "point"), "1,500 points");
});

test("takes an irregular plural", () => {
  assert.equal(countText(1, "activity", "activities"), "1 activity");
  assert.equal(countText(3, "activity", "activities"), "3 activities");
  assert.equal(pluralWord(1, "opportunity", "opportunities"), "opportunity");
  assert.equal(pluralWord(0, "opportunity", "opportunities"), "opportunities");
});
