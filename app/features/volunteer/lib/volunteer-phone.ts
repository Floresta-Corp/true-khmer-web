const NATIONAL_DIGITS_MIN = 8;

/**
 * Drops the country code from a phone number, because the form shows a fixed
 * "+855" in front of the field. Without a "+", "855" is only treated as the
 * country code when a full number follows it: "85 512 345" is a local number.
 */
export function stripCambodiaCountryCode(value: string): string {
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

/** The digits and spaces the phone field accepts, without the country code. */
export function toLocalPhoneInput(value: string): string {
  return stripCambodiaCountryCode(value).replace(/[^\d ]/g, "");
}
