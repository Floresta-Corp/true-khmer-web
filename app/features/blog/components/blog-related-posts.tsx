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
          More stories
        </h2>
        <Link
          to="/khmer-voices"
          className="text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400"
        >
          View all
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
