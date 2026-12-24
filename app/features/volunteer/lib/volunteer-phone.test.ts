import assert from "node:assert/strict";
import { test } from "node:test";
import { ContactInputSchema } from "~/features/volunteer/types/opportunities";
import {
  hasInvalidPhoneCharacters,
  toLocalPhoneInput,
} from "./volunteer-phone";

test("drops the country code from saved and pasted numbers", () => {
  assert.equal(toLocalPhoneInput("+855 12 345 678"), "12 345 678");
  assert.equal(toLocalPhoneInput("+85512345678"), "12345678");
  assert.equal(toLocalPhoneInput("855 12 345 678"), "12 345 678");
});

test("keeps local numbers, including ones starting with 855", () => {
  assert.equal(toLocalPhoneInput("012 345 678"), "012 345 678");
  assert.equal(toLocalPhoneInput("85 512 345"), "85 512 345");
});

test("removes punctuation the API accepts but the form does not", () => {
  assert.equal(toLocalPhoneInput("012-345-678"), "012345678");
});

test("keeps numbers it cannot convert without changing their meaning", () => {
  for (const value of ["+85512345678 ext 9", "+1 202 555 0123"]) {
    assert.equal(toLocalPhoneInput(value), value);
    assert.equal(hasInvalidPhoneCharacters(toLocalPhoneInput(value)), true);
  }
});

test("produces a number the contact schema accepts", () => {
  const result = ContactInputSchema.safeParse({
    email: "a@example.com",
    phone: toLocalPhoneInput("+855 12 345 678"),
  });
  assert.equal(result.success, true);
});
