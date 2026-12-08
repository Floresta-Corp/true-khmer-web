import { useRouteLoaderData } from "react-router";
import {
  FALLBACK_FEATURES,
  isPathEnabled,
  type FeatureMap,
} from "~/lib/features";
import type { loader as rootLoader } from "~/root";

/** The tk-admin feature switches, as read for this page load. */
export function useFeatures(): FeatureMap {
  const rootData = useRouteLoaderData<typeof rootLoader>("root");
  return rootData?.features ?? FALLBACK_FEATURES;
}

/** Filter for link lists: keeps items whose target area is switched on. */
export function useIsPathEnabled() {
  const features = useFeatures();
  return (pathname: string) => isPathEnabled(pathname, features);
}
