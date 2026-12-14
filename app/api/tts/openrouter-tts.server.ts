import { getServerEnv } from "~/lib/server/env";
import type { SpeechSynthesis } from "./tts.server";
// The same clip the Khmer TTS server uses as sophea_km, so English and Khmer
// parts sound like one person. Bundled as a data URI: ~110 KB, server only.
import sopheaVoiceClip from "./voices/sophea-km.mp3?url&inline";

/* English parts are read by HeyGen Voice through OpenRouter. The Khmer model
   gets about 12% of English words wrong; HeyGen, copying the sophea clip, got
   none wrong over the same parts (Whisper large-v3-turbo). */
const OPENROUTER_SPEECH_URL = "https://openrouter.ai/api/v1/audio/speech";
const DEFAULT_MODEL = "heygen/heygen-voice-1-turbo:free";

/* Copying the voice costs about 6 s a request however short the text, so
   HeyGen is the reason English parts are long when it is on. */
const SYNTHESIS_TIMEOUT_MS = 60_000;

/** Whether English parts are read by OpenRouter (an API key is set). */
export function isOpenRouterSpeechEnabled(): boolean {
  return Boolean(getServerEnv("OPENROUTER_API_KEY")?.trim());
}

/**
 * HeyGen answers only with raw 16-bit PCM. Wrap it in a WAV header so the
 * browser can play it, halving 44.1 kHz to 22.05 kHz on the way: still clear
 * for speech, half the download (a 600-letter part is ~35 s of audio).
 */
function pcmToWav(pcm: ArrayBuffer, sampleRate: number, channels: number) {
  const input = new Int16Array(pcm, 0, Math.floor(pcm.byteLength / 2));
  const halve = sampleRate >= 44_100 && channels === 1;
  const samples = halve ? new Int16Array(input.length >> 1) : input;
  if (halve) {
    // Averaging each pair is a simple low-pass before dropping every other sample.
    for (let i = 0; i < samples.length; i++) {
      samples[i] = (input[2 * i] + input[2 * i + 1]) >> 1;
    }
  }
  const rate = halve ? sampleRate / 2 : sampleRate;
  const dataBytes = samples.length * 2;
  const wav = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(wav);
  const ascii = (offset: number, text: string) =>
    [...text].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));

  ascii(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  view.setUint32(16, 16, true); // fmt chunk size
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, channels, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * channels * 2, true); // bytes a second
  view.setUint16(32, channels * 2, true); // bytes a frame
  view.setUint16(34, 16, true); // bits a sample
  ascii(36, "data");
  view.setUint32(40, dataBytes, true);
  new Int16Array(wav, 44).set(samples);
  return wav;
}

/** `audio/pcm;rate=44100;channels=1` → its rate and channel count. */
function pcmFormat(contentType: string) {
  const param = (name: string, fallback: number) =>
    Number(new RegExp(`${name}=(\\d+)`).exec(contentType)?.[1] ?? fallback);
  return { sampleRate: param("rate", 44_100), channels: param("channels", 1) };
}

/** Read English text aloud in the sophea voice with HeyGen, through OpenRouter. */
export async function synthesizeEnglishWithOpenRouter(
  text: string,
): Promise<SpeechSynthesis> {
  const apiKey = getServerEnv("OPENROUTER_API_KEY")?.trim();
  if (!apiKey) return { status: "unconfigured" };
  const model = getServerEnv("OPENROUTER_TTS_MODEL")?.trim() || DEFAULT_MODEL;

  let response: Response;
  try {
    response = await fetch(OPENROUTER_SPEECH_URL, {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        input: text,
        response_format: "pcm", // the only format HeyGen returns
        input_references: [
          { type: "input_audio", input_audio: { data: sopheaVoiceClip } },
        ],
        provider: { options: { heygen: { language: "en" } } },
      }),
      signal: AbortSignal.timeout(SYNTHESIS_TIMEOUT_MS),
    });
  } catch (error) {
    console.error("The OpenRouter speech request did not complete", error);
    return {
      status: "failed",
      httpStatus: 504,
      message: "The voice service did not answer in time.",
    };
  }

  if (!response.ok) {
    // Errors are `{"error": {"code", "message"}}`; 429 is the free-model limit.
    let detail = `HTTP ${response.status}`;
    try {
      const body = (await response.json()) as {
        error?: { code?: number; message?: string };
      };
      if (body.error?.message) detail += `: ${body.error.message}`;
    } catch {
      /* not JSON; the status is all there is */
    }
    console.error(`OpenRouter refused a speech request (${model}) — ${detail}`);
    return {
      status: "failed",
      httpStatus: response.status === 429 ? 503 : 502,
      message: "This story could not be read aloud.",
    };
  }

  const contentType = response.headers.get("content-type") ?? "";
  let audio: ArrayBuffer;
  try {
    audio = await response.arrayBuffer();
  } catch (error) {
    // A 200 whose body broke off: fail, so synthesizePart falls back to Khmer.
    console.error("The OpenRouter speech audio did not arrive", error);
    return {
      status: "failed",
      httpStatus: 502,
      message: "This story could not be read aloud.",
    };
  }
  if (!contentType.startsWith("audio/pcm")) {
    // A format we did not ask for: pass it through as the server labelled it.
    return { status: "ok", audio: new Blob([audio]).stream(), contentType };
  }
  const { sampleRate, channels } = pcmFormat(contentType);
  return {
    status: "ok",
    audio: new Blob([pcmToWav(audio, sampleRate, channels)]).stream(),
    contentType: "audio/wav",
  };
}
