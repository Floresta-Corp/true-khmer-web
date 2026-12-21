import type { Route } from "./+types/search";
import { SearchResultsPage } from "../components/search-results-page";
import { searchLoader } from "../services/search.loader";
import { pageMeta } from "~/lib/seo";

export const loader = searchLoader;

export function meta(args: Route.MetaArgs) {
  const q = args.data?.q;
  return pageMeta(args, {
    title: q ? `Search: ${q}` : "Search",
    description:
      "Search questions, volunteer opportunities and stories on True Khmer.",
    // Result pages are endless query variations; keep them out of the index.
    noindex: true,
  });
}

export default function SearchRoute() {
  return <SearchResultsPage />;
}
