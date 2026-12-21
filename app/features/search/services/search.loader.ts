import { data } from "react-router";
import type { Route } from "project-types/search/route/+types/search";
import { getSiteSearch } from "~/api/search/search.server";

/** Results shown per section; each section links on to its full list. */
const RESULTS_PER_SECTION = 3;
const MAX_QUERY_LENGTH = 300;

export async function searchLoader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, MAX_QUERY_LENGTH);

  if (!q) {
    return data({ q, results: null });
  }

  const result = await getSiteSearch(request, {
    q,
    limit: RESULTS_PER_SECTION,
  });

  return data({ q, results: result.data });
}
