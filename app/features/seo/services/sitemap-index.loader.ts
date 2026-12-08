import { resolveSiteOrigin } from "~/lib/seo/origin.server";
import { SITEMAP_PATHS } from "~/lib/seo/robots-policy";
import { renderSitemapIndex, xmlResponse } from "../lib/xml";
import type { LoaderFunctionArgs } from "react-router";
import { isPathEnabled } from "~/lib/features";
import { featuresContext } from "~/lib/server/features.server";

/**
 * `GET /sitemap.xml` — the index the other sitemaps hang off.
 *
 * Split by section rather than served as one file so that a single failing
 * upstream (Plumpi for events, the courses service) costs us that section's
 * URLs instead of the whole sitemap, and so no one file approaches the
 * 50,000-URL limit as the platform grows.
 */
export function sitemapIndexLoader({ request, context }: LoaderFunctionArgs) {
  const origin = resolveSiteOrigin(request);
  // A switched-off area's sitemap answers 404, so don't advertise it.
  const features = context.get(featuresContext);
  const paths = SITEMAP_PATHS.filter((path) => isPathEnabled(path, features));
  return xmlResponse(renderSitemapIndex(origin, paths));
}
