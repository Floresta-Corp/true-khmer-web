import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { Role } from "~/features/volunteer/types/opportunities";
import { applyAvailability } from "./use-role-availability";

const roles = [{ id: "a", remaining: 3 }] as Role[];
const refreshed = { opportunityId: "o1", readAt: 200, remaining: { a: 0 } };

describe("applyAvailability", () => {
  test("keeps a newer refresh when a delayed loader response arrives", () => {
    assert.equal(
      applyAvailability(roles, 100, "o1", refreshed)[0].remaining,
      0,
    );
  });

  test("prefers loader counts that were read after the refresh", () => {
    assert.equal(
      applyAvailability(roles, 300, "o1", refreshed)[0].remaining,
      3,
    );
  });

  test("ignores counts fetched for another opportunity", () => {
    assert.equal(
      applyAvailability(roles, 100, "o2", refreshed)[0].remaining,
      3,
    );
  });

  test("uses loader counts before the first refresh", () => {
    assert.equal(applyAvailability(roles, 100, "o1", null), roles);
  });
});
