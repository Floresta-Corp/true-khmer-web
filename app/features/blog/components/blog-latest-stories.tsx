import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { cn } from "~/lib/utils";
import type { PublicBlogPostListingItemResponse } from "~/types/api-client";
import { BlogSectionHeading } from "./blog-section-heading";
import {
  STORY_CARD_FRAME,
  StoryCategory,
  StoryCover,
  StoryMeta,
} from "./blog-story-card";

type Post = PublicBlogPostListingItemResponse;

const TITLE = "font-bold leading-[1.35] text-[#1A1A2E]";

/** Tall card: cover on top, filling whatever height the row gives it. */
function TallStory({ post, className }: { post: Post; className?: string }) {
  return (
    <Link
      to={`/khmer-voices/${post.slug}`}
      className={cn(STORY_CARD_FRAME, "flex flex-col", className)}
    >
      <StoryCover
        post={post}
        eager
        className="h-56 shrink-0 lg:h-auto lg:min-h-65 lg:flex-1"
      />
      <div className="flex flex-col px-5.5 pt-5.5 pb-5">
        <StoryCategory post={post} />
        <h3 className={cn(TITLE, "mb-2.5 line-clamp-2 text-xl lg:text-2xl")}>
          {post.title}
        </h3>
        <StoryMeta post={post} />
      </div>
    </Link>
  );
}

/** Wide card: cover on the left, text on the right. */
function WideStory({ post }: { post: Post }) {
  return (
    <Link
      to={`/khmer-voices/${post.slug}`}
      className={cn(STORY_CARD_FRAME, "flex min-h-44 lg:min-h-0 lg:flex-1")}
    >
      <StoryCover post={post} eager className="w-[44%] shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <StoryCategory post={post} />
        <h3
          className={cn(
            TITLE,
            "mb-2.5 line-clamp-3 text-lg sm:text-xl lg:text-2xl",
          )}
        >
          {post.title}
        </h3>
        <StoryMeta post={post} />
      </div>
    </Link>
  );
}

export function BlogLatestStories({
  posts,
  onViewAll,
}: {
  posts: Post[];
  onViewAll: () => void;
}) {
  const [first, second, third, fourth] = posts;
  // The layout is built for exactly four; with fewer, "All stories" has them.
  if (!first || !second || !third || !fourth) return null;

  return (
    <section aria-labelledby="latest-stories" className="mb-14 pt-2">
      <div className="mb-7 flex items-end justify-between gap-4">
        <BlogSectionHeading id="latest-stories">
          Latest Stories
        </BlogSectionHeading>
        <button
          type="button"
          onClick={onViewAll}
          className="inline-flex shrink-0 cursor-pointer items-center gap-2 px-1 py-2 text-sm font-semibold text-[#1A1A2E] transition-[color,gap] duration-200 hover:gap-3 hover:text-[#174FB4]"
        >
          View All
          <ArrowRight className="size-4" aria-hidden />
        </button>
      </div>

      {/* Desktop: tall | two wide stacked | tall. Tablet: tall, tall, then
          the wide pair. Mobile: one column. */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:min-h-140 lg:grid-cols-[1.1fr_1.2fr_1fr] lg:gap-7">
        <TallStory post={first} className="md:order-1" />
        <div className="flex flex-col gap-5 md:order-3 md:col-span-2 md:grid md:grid-cols-2 lg:order-2 lg:col-span-1 lg:flex lg:gap-7">
          <WideStory post={second} />
          <WideStory post={third} />
        </div>
        <TallStory post={fourth} className="md:order-2 lg:order-3" />
      </div>
    </section>
  );
}
