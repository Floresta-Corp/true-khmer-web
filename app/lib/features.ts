/**
 * Product areas that can be switched off from the tk-admin panel. The API
 * (`GET /public/features`) is the source of truth; the website and the mobile
 * app both follow it.
 */
export const FEATURE_KEYS = [
  "forum",
  "volunteer",
  "khmer_voices",
  "events",
  "launchpad",
  "education",
  // Points, tiers, rank and the leaderboard. Off only hides them: the API keeps
  // awarding points and moving members between tiers.
  "points",
] as const;

export type FeatureKey = (typeof FEATURE_KEYS)[number];
export type FeatureMap = Record<FeatureKey, boolean>;

export const FEATURE_LABELS: Record<FeatureKey, string> = {
  forum: "Forum",
  volunteer: "Volunteer",
  khmer_voices: "Khmer Voices",
  events: "Events",
  launchpad: "Launchpad",
  education: "Education",
  points: "Points & Tiers",
};

/**
 * Used only when the API has never answered. Areas that have not launched stay
 * hidden rather than appearing because the switch could not be read.
 */
export const FALLBACK_FEATURES: FeatureMap = {
  forum: true,
  volunteer: true,
  khmer_voices: true,
  events: false,
  launchpad: false,
  education: false,
  points: false,
};

/**
 * Every member-facing path that belongs to an area, matched as a prefix
 * (`/events` covers `/events/all`). Admin pages under `/tk-admin` are left out
 * on purpose so admins can prepare content before an area goes live.
 */
const FEATURE_PATHS: Record<
  FeatureKey,
  { prefixes: string[]; exact?: string[] }
> = {
  forum: {
    prefixes: ["/forum"],
    // My Discussions; "/workspace" itself, not everything under it.
    exact: ["/workspace"],
  },
  volunteer: {
    prefixes: [
      "/volunteer",
      "/workspace/volunteer",
      "/my-applications/detail/volunteer",
      "/api/volunteer-candidate-note",
      "/sitemap-volunteer.xml",
    ],
  },
  khmer_voices: {
    prefixes: [
      "/khmer-voices",
      "/workspace/khmer-voices",
      "/api/blog",
      "/sitemap-blog.xml",
    ],
  },
  events: {
    prefixes: [
      "/events",
      "/my-events",
      "/my-ticket",
      "/api/saved-events",
      "/api/my-events",
      "/api/my-tickets",
      "/sitemap-events.xml",
    ],
  },
  launchpad: {
    prefixes: [
      "/launchpad",
      "/workspace/launchpad",
      "/workspace/projects",
      "/my-applications/detail/projects",
      "/my-applications/detail/project",
      "/api/launchpad",
      "/api/launchpad-candidate-note",
      "/sitemap-launchpad.xml",
    ],
  },
  education: {
    prefixes: [
      "/education",
      "/course-listing",
      "/my-classes",
      "/sitemap-education.xml",
    ],
  },
  points: {
    prefixes: ["/community-standing"],
  },
};

function matchesPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/**
 * The path as the router matches it: percent-decoded and case-folded, since
 * routes match case-insensitively (`/EVENTS/all` and `/%65vents/all` both
 * reach the events page).
 */
function normalizePath(pathname: string) {
  let path = pathname;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    // A malformed escape: decode what can be decoded, leave the rest.
    path = pathname.replace(/%[0-9a-f]{2}/gi, (escape) => {
      try {
        return decodeURIComponent(escape);
      } catch {
        return escape;
      }
    });
  }
  // React Router's data requests end in ".data"; gate them like the page.
  return (
    path
      .toLowerCase()
      .replace(/\.data$/, "")
      .replace(/\/+$/, "") || "/"
  );
}

/** The area a path belongs to, or null for shared pages (home, profile, …). */
export function featureForPath(pathname: string): FeatureKey | null {
  const path = normalizePath(pathname);
  for (const key of FEATURE_KEYS) {
    const { prefixes, exact = [] } = FEATURE_PATHS[key];
    if (exact.includes(path)) return key;
    if (prefixes.some((prefix) => matchesPrefix(path, prefix))) return key;
  }
  return null;
}

/** Whether a link target may be shown, given the current switches. */
export function isPathEnabled(pathname: string, features: FeatureMap) {
  const key = featureForPath(pathname.split(/[?#]/, 1)[0]);
  return key === null || features[key];
}

export function normalizeFeatureMap(
  raw: Partial<Record<string, unknown>> | null | undefined,
): FeatureMap {
  const features = {} as FeatureMap;
  for (const key of FEATURE_KEYS) {
    // A key the API doesn't send yet is on, matching the API's own default.
    // Points are the exception: an API that predates the switch must not make
    // them appear.
    features[key] =
      typeof raw?.[key] === "boolean" ? raw[key] : key !== "points";
  }
  return features;
}
