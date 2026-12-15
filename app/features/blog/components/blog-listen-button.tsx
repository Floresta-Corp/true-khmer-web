import { useEffect, useRef, useState } from "react";
import { Loader2, Pause, Play } from "lucide-react";
import { toast } from "sonner";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { TTS_PART_COUNT_HEADER } from "../types";

interface BlogListenButtonProps {
  slug: string;
}

type ListenState = "idle" | "loading" | "playing" | "paused";

const FALLBACK_ERROR = "This story could not be read aloud.";

/* 1 ms of silence. Safari only lets an audio element start inside the click
   itself; the first part arrives seconds later, so the click plays this on the
   same element to unlock it for the real audio. */
const SILENT_WAV =
  "data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==";

const BUTTON_CLASS =
  "h-8.75 min-w-8.75 cursor-pointer gap-1.5 rounded-[16px] border-0 bg-[#f8fafb] px-3 text-[13px] font-semibold text-[#5b6b80] hover:bg-[#eff3f8] hover:text-[#475569] disabled:opacity-100";

/**
 * Reads the story aloud with the Khmer TTS service (via /api/blog/tts). The
 * story is voiced in parts: the first starts within seconds and each next part
 * loads while the current one plays. Rendered parts are kept, so pausing,
 * resuming and replaying never ask the TTS server again.
 */
export default function BlogListenButton({ slug }: BlogListenButtonProps) {
  const [state, setState] = useState<ListenState>("idle");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const listeningRef = useRef(false);
  const partsRef = useRef(new Map<number, Promise<string>>());
  const urlsRef = useRef<string[]>([]);
  const partCountRef = useRef<number | null>(null);
  const currentPartRef = useRef(0);
  const abortRef = useRef(new AbortController());
  // Set by the "error" listener, so the rejected play() of the same attempt
  // does not report it again. Cleared at the start of every play attempt.
  const errorReportedRef = useRef(false);

  // A different post means different audio; drop what was rendered for the last one.
  useEffect(() => {
    const controller = new AbortController();
    abortRef.current = controller;
    const parts = partsRef.current;
    const urls = urlsRef.current;

    return () => {
      controller.abort();
      audioRef.current?.pause();
      audioRef.current = null;
      listeningRef.current = false;
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.length = 0;
      parts.clear();
      partCountRef.current = null;
      currentPartRef.current = 0;
      setState("idle");
    };
  }, [slug]);

  function fetchPart(index: number): Promise<string> {
    const cached = partsRef.current.get(index);
    if (cached) return cached;

    const promise = (async () => {
      const response = await fetch("/api/blog/tts", {
        method: "POST",
        body: new URLSearchParams({ slug, part: String(index) }),
        signal: abortRef.current.signal,
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error ?? FALLBACK_ERROR);
      }

      partCountRef.current = Number(
        response.headers.get(TTS_PART_COUNT_HEADER) ?? 1,
      );
      const url = URL.createObjectURL(await response.blob());
      urlsRef.current.push(url);
      return url;
    })();

    // A failed part is not kept, so the next click asks for it again.
    promise.catch(() => partsRef.current.delete(index));
    partsRef.current.set(index, promise);
    return promise;
  }

  /** Create the one audio element during the click, so Safari will play it later. */
  function unlockAudio() {
    if (audioRef.current) return;
    const audio = new Audio(SILENT_WAV);
    audioRef.current = audio;
    audio.play().catch(() => {});
  }

  /** Forget a part the browser could not play, so the next click asks for it again. */
  function dropPart(index: number) {
    const cached = partsRef.current.get(index);
    partsRef.current.delete(index);
    void cached?.then((url) => {
      URL.revokeObjectURL(url);
      // In place: the cleanup effect holds this same array.
      const urls = urlsRef.current;
      if (urls.includes(url)) urls.splice(urls.indexOf(url), 1);
    });
  }

  /** A part stopped or never started; let the reader try it again. */
  function stopWithError(index: number, message: string) {
    setState(index > 0 ? "paused" : "idle");
    toast.error(message);
  }

  /** The element, listening for its events once real audio goes in. */
  function getAudio() {
    const audio = audioRef.current ?? new Audio();
    audioRef.current = audio;
    if (listeningRef.current) return audio;
    listeningRef.current = true;
    // An element dropped for another post still fires events; ignore them.
    const isCurrent = () => audioRef.current === audio;

    // "playing", not "play": Pause shows only once sound is actually coming.
    audio.addEventListener("playing", () => {
      if (isCurrent()) setState("playing");
    });
    // A finished part also fires "pause"; that is not the reader pausing.
    audio.addEventListener("pause", () => {
      if (isCurrent() && !audio.ended) setState("paused");
    });
    audio.addEventListener("ended", () => {
      if (!isCurrent()) return;
      const next = currentPartRef.current + 1;
      if (next < (partCountRef.current ?? 0)) {
        void playPart(next);
      } else {
        // The whole story was read; the next click starts from the top.
        currentPartRef.current = 0;
        setState("idle");
      }
    });
    // The part could not be decoded, before or during playback. Detach and
    // drop it, so a retry fetches it fresh instead of replaying a bad blob.
    audio.addEventListener("error", () => {
      if (!isCurrent() || !audio.src.startsWith("blob:")) return;
      const index = currentPartRef.current;
      // Before load(): it clears audio.error, which the catch can no longer see.
      errorReportedRef.current = true;
      audio.removeAttribute("src");
      audio.load();
      dropPart(index);
      stopWithError(index, FALLBACK_ERROR);
    });
    return audio;
  }

  /** Report a rejected play(), unless it was not a failure. */
  function handlePlayError(error: unknown, index: number) {
    // The "error" listener has already reported a part that cannot be decoded.
    if (errorReportedRef.current) return;
    // Paused or given a new source while starting: that is not a failure.
    if (error instanceof DOMException && error.name === "AbortError") return;
    // Anything else (e.g. the browser blocking autoplay) keeps the part for a retry.
    stopWithError(
      index,
      error instanceof Error ? error.message : FALLBACK_ERROR,
    );
  }

  async function playPart(index: number) {
    const { signal } = abortRef.current;
    currentPartRef.current = index;
    setState("loading");

    try {
      const url = await fetchPart(index);
      if (signal.aborted) return;

      const audio = getAudio();
      errorReportedRef.current = false;
      audio.src = url;
      await audio.play();

      const next = index + 1;
      if (next < (partCountRef.current ?? 0)) {
        // Loaded behind the current part; its error surfaces when it is played.
        fetchPart(next).catch(() => {});
      }
    } catch (error) {
      if (signal.aborted) return;
      handlePlayError(error, index);
    }
  }

  async function resume(audio: HTMLAudioElement) {
    const { signal } = abortRef.current;
    setState("loading");
    errorReportedRef.current = false;
    try {
      await audio.play();
    } catch (error) {
      if (signal.aborted || audioRef.current !== audio) return;
      handlePlayError(error, currentPartRef.current);
    }
  }

  function handleClick() {
    const audio = audioRef.current;

    if (state === "playing" && audio) {
      audio.pause();
    } else if (state === "paused" && audio && !audio.ended && audio.src) {
      void resume(audio);
    } else {
      // Not started, finished, or the next part failed to load: (re)load it.
      unlockAudio();
      void playPart(currentPartRef.current);
    }
  }

  const label =
    state === "loading"
      ? "Preparing audio"
      : state === "playing"
        ? "Pause reading"
        : "Listen to this story";

  return (
    <Button
      type="button"
      variant="ghost"
      onClick={handleClick}
      disabled={state === "loading"}
      aria-label={label}
      title={label}
      aria-pressed={state === "playing"}
      className={cn(BUTTON_CLASS, state === "playing" && "text-[#1C5DD4]")}
    >
      {state === "loading" ? (
        <Loader2 className="size-5 animate-spin md:size-4" />
      ) : state === "playing" ? (
        <Pause className="size-5 md:size-4" />
      ) : (
        <Play className="size-5 md:size-4" />
      )}
      <span className="hidden sm:inline">
        {state === "playing" ? "Pause" : "Listen"}
      </span>
    </Button>
  );
}
