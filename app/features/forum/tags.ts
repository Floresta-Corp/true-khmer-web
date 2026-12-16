export function normalizeForumTag(value: string): string {
  return value
    .trim()
    .replace(/^#+/, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-{2,}/g, "-");
}

export const EMPTY_TAG_MESSAGE = "A tag needs letters or numbers, not just #.";

/** Where a hashtag on a post links to: a forum search for that tag. */
export function forumTagSearchHref(tagName: string): string {
  return `/forum/search?${new URLSearchParams({ search: tagName })}`;
}
