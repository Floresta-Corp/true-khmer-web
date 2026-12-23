import { apiRequestPublic } from "~/lib/server/api-client.server";
import type {
  PublicBlogPostListingItemResponse,
  QuestionResponse,
  VolunteerOpportunityListItemResponse,
} from "~/types/api-client";

/**
 * One section of the site-wide search. `available` is false when the area is
 * switched off or its search failed; the section should then be hidden.
 */
export interface SiteSearchSection<T> {
  available: boolean;
  total: number;
  items: T[];
}

// Written by hand: GET /v1/public/search is newer than the staging-generated
// client. The item types are the generated ones each section already uses.
export interface SiteSearchResponse {
  ok: true;
  q: string;
  forum: SiteSearchSection<QuestionResponse>;
  volunteer: SiteSearchSection<VolunteerOpportunityListItemResponse>;
  khmerVoices: SiteSearchSection<PublicBlogPostListingItemResponse>;
}

// GET /v1/public/search
export async function getSiteSearch(
  request: Request,
  query: { q: string; limit?: number },
) {
  const params = new URLSearchParams({ q: query.q });
  if (query.limit !== undefined) params.set("limit", String(query.limit));

  return apiRequestPublic<SiteSearchResponse>(
    request,
    `/public/search?${params.toString()}`,
    { method: "GET" },
  );
}
