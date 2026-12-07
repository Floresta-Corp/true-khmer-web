import { createContext, data, type MiddlewareFunction } from "react-router";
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

let cached: { features: FeatureMap; expiresAt: number } | null = null;
// Requests that arrive while a read is in flight share it instead of each
// calling the API.
let inflight: Promise<FeatureMap> | null = null;

async function loadFeatures(request: Request): Promise<FeatureMap> {
  try {
    const result = await apiRequestPublic<{
      features?: Record<string, unknown>;
    }>(request, "/public/features");
    const features = normalizeFeatureMap(result.data.features);
    cached = { features, expiresAt: Date.now() + FEATURES_TTL_MS };
    return features;
  } catch (error) {
    console.error("[features] could not read feature switches", error);
    // Keep the last answer we had; never guessed, unlaunched areas stay off.
    const features = cached?.features ?? FALLBACK_FEATURES;
    cached = { features, expiresAt: Date.now() + FEATURES_RETRY_MS };
    return features;
  }
}

/** Forget the cached switches, e.g. right after an admin changes one. */
export function invalidateFeaturesCache() {
  cached = null;
}

export async function getFeatures(request: Request): Promise<FeatureMap> {
  if (cached && cached.expiresAt > Date.now()) return cached.features;
  inflight ??= loadFeatures(request).finally(() => {
    inflight = null;
  });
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

  const feature = featureForPath(new URL(request.url).pathname);
  if (feature && !features[feature]) {
    throw data(null, { status: 404, statusText: "Not Found" });
  }

  return next();
};
