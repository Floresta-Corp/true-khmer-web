export function normalizeForumTag(value: string): string {
  return value
    .trim()
    .replace(/^#+/, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-{2,}/g, "-");
}

export const EMPTY_TAG_MESSAGE = "A tag needs letters or numbers, not just #.";
