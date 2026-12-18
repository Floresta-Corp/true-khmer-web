const englishPlural = new Intl.PluralRules("en");

/**
 * The word to use after a count: "point" for 1, "points" otherwise (0 too).
 * The app is English only; pass the plural when it isn't singular + "s".
 */
export function pluralWord(
  count: number,
  singular: string,
  plural = `${singular}s`,
): string {
  return englishPlural.select(count) === "one" ? singular : plural;
}

/** "1 point", "0 points", "1,500 points". */
export function countText(
  count: number,
  singular: string,
  plural?: string,
): string {
  return `${count.toLocaleString("en")} ${pluralWord(count, singular, plural)}`;
}
