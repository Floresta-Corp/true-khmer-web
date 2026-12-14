import { getServerEnv } from "~/lib/server/env";
import { stripHtml } from "~/lib/seo/text";
import {
  isOpenRouterSpeechEnabled,
  synthesizeEnglishWithOpenRouter,
} from "./openrouter-tts.server";

/* The TTS box renders roughly 30 characters a second, so a whole post in one
   request means minutes of silence. Text is voiced in parts of about this size
   instead: the first one plays within seconds and the rest load behind it. */
const PART_MAX_CHARS = 250;

/* English read by the Khmer model gets shorter parts. It is trained mostly on
   Khmer and loses its place in long English: whole 250-letter parts had 19% of
   words wrong, parts of up to 120 letters 11%. */
const PART_MAX_CHARS_EN = 120;

/* English read by HeyGen (OpenRouter) gets long parts. Copying the voice adds
   about 6 s to every request, so a short part takes longer to make than to
   play; 600 letters (~35 s of audio) took about 10 s, with no words wrong. */
const PART_MAX_CHARS_EN_OPENROUTER = 600;

/* One part takes well under 15 s; past this the reader is better served by an
   error than by a spinner that never ends. */
const SYNTHESIS_TIMEOUT_MS = 60_000;

/* Khmer full stops end a sentence even with no space after them; Latin ones
   need the space, so "3.5" and "true-khmer.com" stay whole. A full stop after a
   digit is a list or heading number ("1. ហេតុអ្វី…"), not the end of a sentence. */
const SENTENCE_END = /(?<=[។៕])\s*|(?<=[!?]|\D\.)\s+/u;

/* Ends of blocks. Each becomes the end of a sentence, so the model pauses
   there and two paragraphs never run into one word. */
const BLOCK_END = /<\/(?:p|div|li|h[1-6]|blockquote|tr|section)>|<br\s*\/?>/gi;
const ENDS_A_SENTENCE = /[។៕.!?៖:]$/u;

const KHMER_SCRIPT = /[\u1780-\u17FF]/u;

/** How long a part in this text's language may be. */
function partLimit(text: string): number {
  if (KHMER_SCRIPT.test(text)) return PART_MAX_CHARS;
  return isOpenRouterSpeechEnabled()
    ? PART_MAX_CHARS_EN_OPENROUTER
    : PART_MAX_CHARS_EN;
}

/**
 * Close a line so it ends a sentence: with ។ in Khmer, with a full stop in
 * English. A Khmer ។ in an English post makes the voice read it as Khmer.
 */
export function asSentence(line: string): string {
  const text = line.trim();
  if (!text || ENDS_A_SENTENCE.test(text)) return text;
  return `${text}${KHMER_SCRIPT.test(text) ? "។" : "."}`;
}

/**
 * The language a part is sent as. Both skip the TTS server's transliteration
 * ("auto"), which is made for romanized Khmer chat ("sl bong nas") and turns
 * real English into Khmer script: "to" became ទៅ, "consultants" កូនស៊ុលតានទោស.
 * Posts are written in Khmer script or English, never romanized Khmer.
 */
export function speechLanguage(text: string): "km" | "en" {
  return KHMER_SCRIPT.test(text) ? "km" : "en";
}

/**
 * Editor HTML to the text that is read aloud. Images and their captions are
 * left out ("pic from: Duolingo" is not part of the story), and every block
 * ends a sentence. Odd fragments like a caption glued to the next paragraph
 * make the TTS model loop and say a phrase over again.
 */
export function htmlToSpeechText(html: string): string {
  return html
    .replace(/<(script|style|figure|figcaption)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<img\b[^>]*>/gi, " ")
    .split(BLOCK_END)
    .map((block) => stripHtml(block))
    .filter(Boolean)
    .map(asSentence)
    .join(" ");
}

/**
 * Cut a sentence longer than its limit: after the last comma before the limit,
 * so a clause stays whole, else at the last space.
 */
function splitLong(sentence: string): string[] {
  const parts: string[] = [];
  const limit = partLimit(sentence);
  let rest = sentence;
  while (rest.length > limit) {
    const comma = rest.lastIndexOf(", ", limit - 1);
    const space = rest.lastIndexOf(" ", limit);
    // Khmer often runs for a long stretch with no spaces at all.
    const cut =
      comma > limit * 0.4 ? comma + 1 : space > limit * 0.4 ? space : limit;
    parts.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) parts.push(rest);
  return parts;
}

/**
 * Split text into the parts it is voiced in: whole sentences of one language
 * packed up to that language's limit. A new part starts where the language
 * changes, so each part goes whole to the voice that reads its language best.
 * The split is deterministic, so part N of a post is the same text on every
 * request.
 */
export function splitForSpeech(text: string): string[] {
  const parts: string[] = [];
  let current = "";

  for (const sentence of text.split(SENTENCE_END).flatMap(splitLong)) {
    if (!sentence) continue;
    const sameLanguage =
      speechLanguage(current || sentence) === speechLanguage(sentence);
    const limit = partLimit(sentence);
    if (
      current &&
      (!sameLanguage || current.length + 1 + sentence.length > limit)
    ) {
      parts.push(current);
      current = sentence;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
  }
  if (current) parts.push(current);
  return parts;
}

/* ---------------------------------------------------------------- numbers
   The TTS model cannot read digits: "១៦លាន" comes out as noise and "2024" in a
   Khmer sentence as a made-up word. Numbers are written out in Khmer words
   before a part is sent. */

const ONES = [
  "សូន្យ",
  "មួយ",
  "ពីរ",
  "បី",
  "បួន",
  "ប្រាំ",
  "ប្រាំមួយ",
  "ប្រាំពីរ",
  "ប្រាំបី",
  "ប្រាំបួន",
];
const TENS = [
  "",
  "ដប់",
  "ម្ភៃ",
  "សាមសិប",
  "សែសិប",
  "ហាសិប",
  "ហុកសិប",
  "ចិតសិប",
  "ប៉ែតសិប",
  "កៅសិប",
];

/** A number token: digits (Khmer or Latin), optional thousands groups, decimals and %. */
const NUMBER = /[0-9០-៩]+(?:,[0-9០-៩]{3})*(?:\.[0-9០-៩]+)?%?/gu;
const KHMER_LETTER = /[\u1780-\u17DF]/u; // Khmer script without its digits (U+17E0-17E9)
const ANY_LETTER = /[\p{L}\u1780-\u17DF]/u;

function toLatinDigits(value: string): string {
  return value.replace(/[០-៩]/gu, (d) => String(d.charCodeAt(0) - 0x17e0));
}

function digitByDigit(digits: string): string {
  return [...digits].map((d) => ONES[Number(d)]).join("");
}

function below1000(n: number): string {
  const hundreds = Math.floor(n / 100);
  const tens = Math.floor((n % 100) / 10);
  const ones = n % 10;
  return (
    (hundreds ? `${ONES[hundreds]}រយ` : "") +
    (tens ? TENS[tens] : "") +
    (ones ? ONES[ones] : "")
  );
}

/** 0 - 999,999 with the Khmer units ពាន់ (10³), ម៉ឺន (10⁴) and សែន (10⁵). */
function belowMillion(n: number): string {
  const sen = Math.floor(n / 100_000);
  const meun = Math.floor(n / 10_000) % 10;
  const poan = Math.floor(n / 1000) % 10;
  return (
    (sen ? `${ONES[sen]}សែន` : "") +
    (meun ? `${ONES[meun]}ម៉ឺន` : "") +
    (poan ? `${ONES[poan]}ពាន់` : "") +
    below1000(n % 1000)
  );
}

function integerToKhmer(n: number): string {
  if (n === 0) return ONES[0];
  const millions = Math.floor(n / 1_000_000);
  // 2,000,000,000 is ពីរពាន់លាន: the count of millions is itself a number.
  return (
    (millions ? `${integerToKhmer(millions)}លាន` : "") +
    belowMillion(n % 1_000_000)
  );
}

function numberToKhmer(token: string): string {
  const percent = token.endsWith("%");
  const [whole, fraction] = toLatinDigits(token.replace(/[%,]/g, "")).split(
    ".",
  );
  const words =
    // Phone numbers, codes and anything huge are read digit by digit.
    (whole.length > 1 && whole.startsWith("0")) || whole.length > 15
      ? digitByDigit(whole)
      : integerToKhmer(Number(whole));
  return (
    words +
    (fraction ? `ចុច${digitByDigit(fraction)}` : "") +
    (percent ? "ភាគរយ" : "")
  );
}

/** The nearest letter before or after a position, skipping spaces and punctuation. */
function nearestLetter(text: string, from: number, step: 1 | -1): string {
  for (let i = from; i >= 0 && i < text.length; i += step) {
    if (ANY_LETTER.test(text[i])) return text[i];
  }
  return "";
}

/**
 * Write numbers out in Khmer words. Khmer digits always; Latin digits when they
 * sit in Khmer text ("ឆ្នាំ 2024"), but not inside English ("Version 3.5").
 */
export function verbalizeNumbers(text: string): string {
  return text.replace(NUMBER, (token, offset: number) => {
    if (/[0-9]/.test(token)) {
      const before = nearestLetter(text, offset - 1, -1);
      const after = nearestLetter(text, offset + token.length, 1);
      const inKhmer = KHMER_LETTER.test(before) || KHMER_LETTER.test(after);
      if (!inKhmer && (before || after)) return token;
    }
    return numberToKhmer(token);
  });
}

/**
 * English is a second language for this voice model: at its defaults it reads
 * English quickly (about 155 words a minute) and slurs more words. More
 * diffusion steps and a 0.9 speed bring it to about 135 words a minute with
 * fewer misheard words (measured with Whisper). Khmer keeps the defaults.
 */
const ENGLISH_RENDERING = { steps: 16, speed: 0.9 } as const;

export type SpeechSynthesis =
  | { status: "ok"; audio: ReadableStream<Uint8Array>; contentType: string }
  | { status: "unconfigured" }
  | { status: "failed"; httpStatus: number; message: string };

/**
 * Whether stories can be read aloud: both voices are configured, the Khmer
 * TTS server (TTS_API_URL) and HeyGen for English (OPENROUTER_API_KEY).
 * Without either, the Listen button is hidden and the route refuses.
 */
export function isListenAvailable(): boolean {
  return (
    Boolean(getServerEnv("TTS_API_URL")?.trim()) && isOpenRouterSpeechEnabled()
  );
}

/**
 * Read one part aloud with the voice for its language: English through
 * HeyGen when OPENROUTER_API_KEY is set, everything else (and English when
 * HeyGen fails, e.g. the free model's daily limit) with the Khmer TTS server.
 */
export async function synthesizePart(text: string): Promise<SpeechSynthesis> {
  const lang = speechLanguage(text);
  if (lang === "en" && isOpenRouterSpeechEnabled()) {
    const result = await synthesizeEnglishWithOpenRouter(text);
    if (result.status === "ok") return result;
    console.warn("English part falls back to the Khmer TTS server.");
  }
  return synthesizeSpeech(text, lang);
}

/**
 * Render text to mp3 with the Khmer TTS server (tts_test, `POST /tts`).
 * The key stays here on the server; the browser only ever sees the audio.
 */
export async function synthesizeSpeech(
  text: string,
  lang: "km" | "en",
): Promise<SpeechSynthesis> {
  const baseUrl = getServerEnv("TTS_API_URL")?.trim().replace(/\/+$/, "");
  const apiKey = getServerEnv("TTS_API_KEY")?.trim();
  const voiceId = getServerEnv("TTS_VOICE_ID")?.trim();

  if (!baseUrl) {
    console.warn(
      "TTS_API_URL is not set. Khmer voices cannot be read aloud until it is configured.",
    );
    return { status: "unconfigured" };
  }

  const headers: HeadersInit = {
    "content-type": "application/json",
    accept: "audio/mpeg",
  };
  if (apiKey) headers.authorization = `Bearer ${apiKey}`;

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/tts`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        text,
        lang,
        format: "mp3",
        ...(lang === "en" ? ENGLISH_RENDERING : {}),
        ...(voiceId ? { voice_id: voiceId } : {}),
      }),
      signal: AbortSignal.timeout(SYNTHESIS_TIMEOUT_MS),
    });
  } catch (error) {
    console.error("The TTS request did not complete", error);
    return {
      status: "failed",
      httpStatus: 504,
      message: "The voice service did not answer in time.",
    };
  }

  if (!response.ok || !response.body) {
    // Errors are `{"error": {"code", "message", "request_id"}}`.
    let detail = `HTTP ${response.status}`;
    try {
      const body = (await response.json()) as {
        error?: { code?: string; message?: string; request_id?: string };
      };
      if (body.error) {
        detail = `${body.error.code ?? response.status}: ${body.error.message ?? ""} (request ${body.error.request_id ?? "?"})`;
      }
    } catch {
      /* not JSON; the status is all there is */
    }
    console.error(`The TTS server refused a request — ${detail}`);

    return {
      status: "failed",
      httpStatus: response.status === 503 ? 503 : 502,
      message:
        response.status === 503
          ? "The voice service is busy. Try again in a moment."
          : "This story could not be read aloud.",
    };
  }

  return {
    status: "ok",
    audio: response.body,
    contentType: response.headers.get("content-type") ?? "audio/mpeg",
  };
}
