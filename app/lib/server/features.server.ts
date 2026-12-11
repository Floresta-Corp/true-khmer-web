import { createContext, data, type MiddlewareFunction } from "react-router";
import { splitLocalePath } from "~/lib/i18n/locale";
import { apiRequestPublic } from "~/lib/server/api-client.server";
import {
  FALLBACK_FEATURES,
  featureForPath,
  normalizeFeatureMap,
  type FeatureMap,
} from "~/lib/features";

// Every request reads the switches, so keep them in memory briefly. A change
// in tk-admin reaches the website within this window (plus the API's own
// 15-second cache).
const FEATURES_TTL_MS = 30 * 1000;
// After a failed read, wait this long before asking the API again.
const FEATURES_RETRY_MS = 5 * 1000;
// Every page waits on this read, so a hung API must not hang the site: give
// up and use the last known switches instead.
const FEATURES_TIMEOUT_MS = 3 * 1000;

let cached: { features: FeatureMap; expiresAt: number } | null = null;
// Requests that arrive while a read is in flight share it instead of each
// calling the API.
let inflight: Promise<FeatureMap> | null = null;
// Bumped by every invalidation. A read that started before the latest
// invalidation may carry the old switches, so it must not be cached or shared.
let generation = 0;

async function loadFeatures(request: Request): Promise<FeatureMap> {
  const startedAt = generation;
  try {
    const result = await apiRequestPublic<{
      features?: Record<string, unknown>;
    }>(request, "/public/features", {
      signal: AbortSignal.timeout(FEATURES_TIMEOUT_MS),
    });
    const features = normalizeFeatureMap(result.data.features);
    if (startedAt === generation) {
      cached = { features, expiresAt: Date.now() + FEATURES_TTL_MS };
    }
    return features;
  } catch (error) {
    console.error("[features] could not read feature switches", error);
    // Keep the last answer we had; never guessed, unlaunched areas stay off.
    const features = cached?.features ?? FALLBACK_FEATURES;
    if (startedAt === generation) {
      cached = { features, expiresAt: Date.now() + FEATURES_RETRY_MS };
    }
    return features;
  }
}

/**
 * Mark the cached switches stale, e.g. right after an admin changes one. The
 * next request reads them again; if that read fails, the last answer is kept
 * rather than the built-in fallback.
 */
export function invalidateFeaturesCache() {
  generation += 1;
  inflight = null;
  if (cached) cached = { ...cached, expiresAt: 0 };
}

export async function getFeatures(request: Request): Promise<FeatureMap> {
  if (cached && cached.expiresAt > Date.now()) return cached.features;
  if (!inflight) {
    const read = loadFeatures(request).finally(() => {
      if (inflight === read) inflight = null;
    });
    inflight = read;
  }
  return inflight;
}

/** The switches read for this request, for loaders that render navigation. */
export const featuresContext = createContext<FeatureMap>(FALLBACK_FEATURES);

/**
 * Runs before any loader or action. A page, data request or resource route
 * that belongs to a switched-off area answers 404 — even when the URL is typed
 * by hand — and its loaders never call the API.
 */
export const featureGateMiddleware: MiddlewareFunction<Response> = async (
  { request, context },
  next,
) => {
  const features = await getFeatures(request);
  context.set(featuresContext, features);

  // /km/forum is the forum too.
  const feature = featureForPath(
    splitLocalePath(new URL(request.url).pathname).pathname,
  );
  if (feature && !features[feature]) {
    throw data(null, { status: 404, statusText: "Not Found" });
  }

  return next();
};
