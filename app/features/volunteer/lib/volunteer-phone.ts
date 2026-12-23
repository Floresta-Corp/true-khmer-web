const NATIONAL_DIGITS_MIN = 8;

/**
 * Drops the country code from a phone number, because the form shows a fixed
 * "+855" in front of the field. Without a "+", "855" is only treated as the
 * country code when a full number follows it: "85 512 345" is a local number.
 */
function stripCambodiaCountryCode(value: string): string {
  const trimmed = value.trimStart();
  const withPlus = /^\+\s*855\s*/;
  if (withPlus.test(trimmed)) return trimmed.replace(withPlus, "");

  const digits = trimmed.replace(/\D/g, "");
  if (
    digits.startsWith("855") &&
    digits.length >= "855".length + NATIONAL_DIGITS_MIN
  ) {
    return trimmed.replace(/^855\s*/, "");
  }
  return value;
}

/** Whether the phone field holds something other than digits and spaces. */
export function hasInvalidPhoneCharacters(value: string): boolean {
  return /[^\d ]/.test(value);
}

/**
 * Converts a phone number to the digits and spaces the form accepts.
 *
 * Only separators are removed. Anything else, such as an extension or a foreign
 * country code, is returned unchanged for the user to correct: dropping it
 * would silently turn the value into a different number.
 */
export function toLocalPhoneInput(value: string): string {
  const local = stripCambodiaCountryCode(value).replace(/[().\-\s]/g, (char) =>
    /\s/.test(char) ? " " : "",
  );
  return hasInvalidPhoneCharacters(local) ? value : local;
}
