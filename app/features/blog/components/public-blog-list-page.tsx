import {
  useLoaderData,
  useLocation,
  useNavigate,
  useNavigation,
} from "react-router";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useMemo } from "react";
import { InfiniteScrollTrigger } from "~/components/infinite-scroll-trigger";
import type { blogLoader } from "../services/blog.loader";
import { BlogCategoryNav } from "./blog-category-nav";
import { BlogLatestStories } from "./blog-latest-stories";
import { BlogSearchInput } from "./blog-search-input";
import { BlogSectionHeading } from "./blog-section-heading";
import { BlogSortMenu, type BlogSort } from "./blog-sort-menu";
import { BlogStoryCard } from "./blog-story-card";
import { PublicBlogHero } from "./public-blog-hero";
import {
  PublicBlogGridSkeleton,
  STORY_GRID,
} from "./public-blog-list-skeleton";

const BLOGS_PAGE_SIZE = 6;
const LIST_PATH = "/khmer-voices";
const ALL_STORIES_ID = "all-articles";

function buildBlogUrl(input: {
  page?: number;
  category?: string;
  search?: string;
  sort?: BlogSort;
}) {
  const params = new URLSearchParams();
  if (input.page && input.page > 1) params.set("page", String(input.page));
  if (input.category) params.set("category", input.category);
  if (input.search) params.set("search", input.search);
  if (input.sort && input.sort !== "newest") params.set("sort", input.sort);
  const query = params.toString();
  return query ? `${LIST_PATH}?${query}` : LIST_PATH;
}

function scrollToAllStories() {
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  // `scroll-mt-*` on the heading keeps it clear of the sticky navbar.
  document.getElementById(ALL_STORIES_ID)?.scrollIntoView({
    behavior: reduceMotion ? "auto" : "smooth",
    block: "start",
  });
}

export function PublicBlogListPage() {
  const {
    categories,
    activeCategory,
    latestPosts,
    posts,
    search,
    sort,
    page,
    hasMore,
  } = useLoaderData<typeof blogLoader>();
  const navigate = useNavigate();
  const location = useLocation();
  const navigation = useNavigation();
  const prefersReducedMotion = useReducedMotion();

  const pendingParams = navigation.location
    ? new URLSearchParams(navigation.location.search)
    : null;
  const isNavigatingToList =
    navigation.state !== "idle" && navigation.location?.pathname === LIST_PATH;
  const isLoadingMore =
    isNavigatingToList && Number(pendingParams?.get("page") || "1") > page;
  const isChangingFilters = isNavigatingToList && !isLoadingMore;

  const cardVariants = useMemo(
    () => ({
      hidden: { opacity: 0, y: prefersReducedMotion ? 0 : 24 },
      show: (index: number) => ({
        opacity: 1,
        y: 0,
        transition: {
          duration: prefersReducedMotion ? 0 : 0.35,
          ease: "easeOut" as const,
          delay: prefersReducedMotion ? 0 : (index % BLOGS_PAGE_SIZE) * 0.05,
        },
      }),
      exit: {
        opacity: 0,
        transition: { duration: prefersReducedMotion ? 0 : 0.15 },
      },
    }),
    [prefersReducedMotion],
  );

  const gridKey = `${activeCategory?.slug ?? "all"}-${search}-${sort}`;

  // "Read our stories" / "View All": drop any filters, then go to the list.
  async function showAllStories() {
    if (location.search) {
      await navigate(LIST_PATH, { preventScrollReset: true });
    }
    scrollToAllStories();
  }

  function handleLoadMore() {
    if (!hasMore || isLoadingMore) return;
    navigate(
      buildBlogUrl({
        page: page + 1,
        category: activeCategory?.slug,
        search,
        sort,
      }),
      { preventScrollReset: true },
    );
  }

  return (
    <>
      <PublicBlogHero onReadStories={showAllStories} />

      <main className="bg-white pt-8 pb-20 font-sans lg:pt-10">
        <div className="site-container">
          <BlogLatestStories posts={latestPosts} onViewAll={showAllStories} />

          <BlogSectionHeading
            id={ALL_STORIES_ID}
            className="mb-7 scroll-mt-[calc(var(--navbar-height)+1.5rem)]"
          >
            All stories
          </BlogSectionHeading>

          <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-6">
            <BlogCategoryNav
              categories={categories}
              activeCategory={activeCategory}
              buildHref={(slug) =>
                buildBlogUrl({ category: slug, search, sort })
              }
            />
            <div className="flex items-center gap-4 lg:contents">
              {/* Keyed so the input resets when the URL's search changes. */}
              <BlogSearchInput
                key={search}
                defaultSearch={search}
                buildHref={(value) =>
                  buildBlogUrl({
                    category: activeCategory?.slug,
                    search: value,
                    sort,
                  })
                }
              />
              <BlogSortMenu
                sort={sort}
                onChange={(value) =>
                  navigate(
                    buildBlogUrl({
                      category: activeCategory?.slug,
                      search,
                      sort: value,
                    }),
                    { preventScrollReset: true },
                  )
                }
              />
            </div>
          </div>

          <AnimatePresence mode="wait">
            {isChangingFilters ? (
              <motion.div
                key={`skeleton-${gridKey}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              >
                <PublicBlogGridSkeleton count={BLOGS_PAGE_SIZE} />
              </motion.div>
            ) : posts.length > 0 ? (
              <motion.div
                key={gridKey}
                className={STORY_GRID}
                initial="hidden"
                animate="show"
                exit="exit"
              >
                {posts.map((post, index) => (
                  <motion.div
                    key={post.id}
                    variants={cardVariants}
                    custom={index}
                    className="h-full"
                  >
                    <BlogStoryCard post={post} />
                  </motion.div>
                ))}
              </motion.div>
            ) : (
              <motion.p
                key={`empty-${gridKey}`}
                className="text-sm text-[#9A9AB0]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              >
                {search
                  ? `No articles matched "${search}".`
                  : "No articles found."}
              </motion.p>
            )}
          </AnimatePresence>

          {!isChangingFilters ? (
            <div className="mt-8">
              {/* Keyed by page so the observer re-attaches after each load and
                  fires again if the sentinel is still on screen. */}
              <InfiniteScrollTrigger
                key={page}
                hasMore={hasMore}
                isLoading={isLoadingMore}
                onTrigger={handleLoadMore}
              />
            </div>
          ) : null}
        </div>
      </main>
    </>
  );
}
