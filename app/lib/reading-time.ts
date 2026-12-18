import { stripHtml } from "./seo/text";

/** A comfortable pace for screen reading; the estimate is a rough guide. */
const WORDS_PER_MINUTE = 200;

let segmenter: Intl.Segmenter | null | undefined;

/* Khmer writes words without spaces, so splitting on whitespace would count a
   whole sentence as one word. ICU's Khmer dictionary finds the word breaks;
   Latin text in the same story is split the usual way. */
function getSegmenter(): Intl.Segmenter | null {
  if (segmenter === undefined) {
    segmenter =
      typeof Intl !== "undefined" && "Segmenter" in Intl
        ? new Intl.Segmenter("km", { granularity: "word" })
        : null;
  }
  return segmenter;
}

export function countWords(text: string): number {
  const words = getSegmenter();
  if (!words) return text.split(/\s+/).filter(Boolean).length;

  let count = 0;
  for (const part of words.segment(text)) {
    if (part.isWordLike) count += 1;
  }
  return count;
}

/** Minutes to read a story's editor HTML, never less than one. */
export function readingMinutes(html: string | null | undefined): number {
  return Math.max(
    1,
    Math.round(countWords(stripHtml(html)) / WORDS_PER_MINUTE),
  );
}
