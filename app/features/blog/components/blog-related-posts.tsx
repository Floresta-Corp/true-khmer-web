import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import type { PublicBlogPostListingItemResponse } from "~/types/api-client";
import { PublicBlogCard } from "./public-blog-card";

/** The same cards as the Khmer Voices list, closing the detail page. */
export default function BlogRelatedPosts({
  posts,
}: {
  posts: PublicBlogPostListingItemResponse[];
}) {
  if (posts.length === 0) return null;

  return (
    <section aria-labelledby="related-stories" className="mt-8">
      <div className="flex items-end justify-between gap-4">
        <h2
          id="related-stories"
          className="text-xl font-semibold tracking-[-0.44px] text-[#030213] sm:text-2xl dark:text-slate-100"
        >
          Related stories
        </h2>
        <Link
          to="/khmer-voices"
          className="group inline-flex items-center justify-center gap-1.5 text-sm font-bold text-slate-900 no-underline transition-colors hover:text-[#2f6fe4] hover:no-underline dark:text-slate-100 dark:hover:text-blue-400"
        >
          <span>All stories</span>
          <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
        {posts.slice(0, 3).map((post, index) => (
          // Two columns would leave the third card alone on its own row.
          <div
            key={post.id}
            className={index === 2 ? "md:max-lg:hidden" : undefined}
          >
            <PublicBlogCard post={post} />
          </div>
        ))}
      </div>
    </section>
  );
}
