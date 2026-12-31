import assert from "node:assert/strict";
import { test } from "node:test";
import {
  FALLBACK_FEATURES,
  isPathEnabled,
  normalizeFeatureMap,
} from "./features";

test("points stay hidden unless the API says they are on", () => {
  assert.equal(FALLBACK_FEATURES.points, false);
  assert.equal(normalizeFeatureMap({ forum: true }).points, false);
  assert.equal(normalizeFeatureMap(null).points, false);
  assert.equal(normalizeFeatureMap({ points: false }).points, false);
  assert.equal(normalizeFeatureMap({ points: true }).points, true);
});

test("other areas the API doesn't send yet stay on", () => {
  assert.equal(normalizeFeatureMap({}).forum, true);
});

test("the community standing page follows the points switch", () => {
  const off = normalizeFeatureMap({ points: false });
  const on = normalizeFeatureMap({ points: true });
  assert.equal(isPathEnabled("/community-standing?tab=points", off), false);
  assert.equal(isPathEnabled("/community-standing?tab=points", on), true);
  assert.equal(isPathEnabled("/myspace", off), true);
});
