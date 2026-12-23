import { z } from "zod";
import { data } from "react-router";
import type { Route } from "project-types/blog/route/+types/blog";
import {
  getPublicBlogCategories,
  getPublicBlogPosts,
} from "~/api/blog/blog-public.server";

const BLOGS_PAGE_SIZE = 6;
// "Latest Stories" is a fixed four-card layout of the newest posts.
const LATEST_STORIES_COUNT = 4;

const querySchema = z.object({
  sort: z.enum(["newest", "oldest"]).optional().default("newest"),
  category: z.string().optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
});

export function headers() {
  return {
    // The document response includes app-layout's SSR'd navbar, which is
    // per-user. A shared cache (Vercel's CDN) keys on URL only, so any
    // `public`/`s-maxage` value here serves one visitor's account to everyone.
    "Cache-Control": "private, no-cache, no-store, must-revalidate",
  };
}

export async function blogLoader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const query = querySchema.parse(
    Object.fromEntries(url.searchParams.entries()),
  );

  const [categoriesResult, latestResult, listingResult] = await Promise.all([
    getPublicBlogCategories(request),
    // Unfiltered: the newest stories stay put while "All stories" is filtered.
    getPublicBlogPosts(request, {
      page: 1,
      pageSize: LATEST_STORIES_COUNT,
      sort: "newest",
    }),
    getPublicBlogPosts(request, {
      page: 1,
      pageSize: query.page * BLOGS_PAGE_SIZE,
      categorySlug: query.category,
      search: query.search,
      sort: query.sort,
    }),
  ]);

  const categories = categoriesResult.data.categories;
  const activeCategory = query.category
    ? (categories.find((category) => category.slug === query.category) ?? null)
    : null;

  return data({
    categories,
    activeCategory,
    latestPosts: latestResult.data.data,
    posts: listingResult.data.data,
    search: query.search ?? "",
    sort: query.sort,
    page: query.page,
    hasMore: listingResult.data.meta.total > query.page * BLOGS_PAGE_SIZE,
  });
}
