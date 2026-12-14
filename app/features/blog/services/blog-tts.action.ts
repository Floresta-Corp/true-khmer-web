import type { ActionFunctionArgs } from "react-router";
import { getPublicBlogPostBySlug } from "~/api/blog/blog-public.server";
import {
  asSentence,
  htmlToSpeechText,
  isListenAvailable,
  splitForSpeech,
  synthesizePart,
  verbalizeNumbers,
} from "~/api/tts/tts.server";
import { ProtectedApiError } from "~/lib/server/api-client.server";
import { TTS_PART_COUNT_HEADER } from "../types";

function jsonError(status: number, error: string, setCookie?: string) {
  return Response.json(
    { ok: false, error },
    { status, headers: setCookie ? { "Set-Cookie": setCookie } : undefined },
  );
}

/**
 * Read a published Khmer voice aloud, one part at a time (`slug`, `part`).
 * The browser sends only the slug; the text comes from the post itself, so
 * this route cannot be used to voice arbitrary text with our TTS key.
 */
export async function blogTtsAction({ request }: ActionFunctionArgs) {
  if (!isListenAvailable()) {
    return jsonError(503, "Listening is not available right now.");
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError(400, "Expected a form body with a slug.");
  }

  const slug = String(formData.get("slug") ?? "").trim();
  const part = Number(formData.get("part") ?? 0);
  if (!slug) return jsonError(400, "Missing slug.");
  if (!Number.isInteger(part) || part < 0) {
    return jsonError(400, "Invalid part.");
  }

  let lookup: Awaited<ReturnType<typeof getPublicBlogPostBySlug>>;
  try {
    lookup = await getPublicBlogPostBySlug(request, slug);
  } catch (error) {
    if (error instanceof ProtectedApiError && error.status === 404) {
      return jsonError(404, "This story was not found.");
    }
    throw error;
  }
  const { post } = lookup.data;
  // If the lookup refreshed the session, the browser must get the new tokens:
  // replaying the rotated refresh token later would sign the reader out.
  const { setCookie } = lookup;

  // Title first, then the body, with a sentence break between them.
  const parts = splitForSpeech(
    `${asSentence(post.title)} ${htmlToSpeechText(post.content)}`,
  );
  if (part >= parts.length) return jsonError(404, "No such part.", setCookie);

  // Numbers are written out after splitting, so "1. ហេតុអ្វី…" is not cut at its full stop.
  const text = verbalizeNumbers(parts[part]);
  const result = await synthesizePart(text);

  if (result.status === "unconfigured") {
    return jsonError(503, "Listening is not available right now.", setCookie);
  }
  if (result.status === "failed") {
    return jsonError(result.httpStatus, result.message, setCookie);
  }

  const headers = new Headers({
    "Content-Type": result.contentType,
    "Cache-Control": "private, no-store",
    [TTS_PART_COUNT_HEADER]: String(parts.length),
  });
  if (setCookie) headers.set("Set-Cookie", setCookie);
  return new Response(result.audio, { headers });
}
