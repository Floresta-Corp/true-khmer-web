import { data } from "react-router";
import type { Route } from "project-types/search/route/+types/search";
import {
  getSiteSearch,
  type SiteSearchResponse,
} from "~/api/search/search.server";

/** Results shown per section; each section links on to its full list. */
const RESULTS_PER_SECTION = 3;
const MAX_QUERY_LENGTH = 300;

const UNAVAILABLE = { available: false, total: 0, items: [] };

export async function searchLoader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, MAX_QUERY_LENGTH);

  if (!q) {
    return data({ q, results: null });
  }

  try {
    const result = await getSiteSearch(request, {
      q,
      limit: RESULTS_PER_SECTION,
    });
    return data({ q, results: result.data });
  } catch (error) {
    // Keep the search form on screen: a failed request reads as every section
    // unavailable, the same state a section-level failure already shows.
    console.error("Site search request failed", error);
    const results: SiteSearchResponse = {
      ok: true,
      q,
      forum: UNAVAILABLE,
      volunteer: UNAVAILABLE,
      khmerVoices: UNAVAILABLE,
    };
    return data({ q, results });
  }
}
