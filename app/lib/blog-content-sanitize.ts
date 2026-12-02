// Colours come only from the editor's palette, so accept plain hex and nothing else.
const HEX_COLOR = [/^#[0-9a-f]{6}$/i];

export const BLOG_CONTENT_EXTRA_ALLOWED_TAGS = ["figure", "figcaption", "mark"];

export const BLOG_CONTENT_EXTRA_ALLOWED_ATTRIBUTES: Record<string, string[]> = {
  figure: ["data-type", "data-display-width", "data-image-width", "style"],
  img: ["style"],
  mark: ["data-color"],
  // Task lists: the checkbox is drawn with CSS from `data-checked`, so no
  // <input> elements reach the published page.
  ul: ["data-type"],
  li: ["data-type", "data-checked"],
  th: ["colspan", "rowspan"],
  td: ["colspan", "rowspan"],
};

export const BLOG_CONTENT_EXTRA_ALLOWED_STYLES: Record<
  string,
  Record<string, RegExp[]>
> = {
  span: { color: HEX_COLOR },
  mark: { "background-color": HEX_COLOR },
};
