import { cn } from "~/lib/utils";
import type { PublicBlogPostResponse } from "~/types/api-client";

const FALLBACK_BLOG_IMAGE = "/images/hero-background-image.webp";

/**
 * The story's cover with its title laid over it, framed like the volunteer and
 * launchpad detail covers so every detail page opens the same way.
 */
export default function BlogDetailCover({
  post,
}: {
  post: PublicBlogPostResponse;
}) {
  const labels = [
    post.categoryName ? { name: post.categoryName, type: "category" } : null,
    post.isFeatured ? { name: "Featured", type: "featured" } : null,
  ].filter((label) => label !== null);

  return (
    <div className="relative h-80 overflow-hidden rounded-3xl bg-slate-200 sm:h-100 dark:bg-slate-800">
      <img
        src={post.coverImageUrl || FALLBACK_BLOG_IMAGE}
        alt={post.coverImageAlt || post.title}
        decoding="async"
        fetchPriority="high"
        className="absolute inset-0 size-full object-cover"
      />
      {/* Long Khmer titles run to three lines, so the shade climbs higher
          than on the volunteer cover to keep every line readable. */}
      <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/30 via-45% to-transparent to-75%" />

      <div className="absolute inset-x-6 bottom-6 flex min-w-0 flex-col gap-3 sm:inset-x-8 sm:bottom-8">
        {labels.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {labels.map((label) => (
              <span
                key={label.name}
                className={cn(
                  "rounded-xl px-2 py-1 text-[10px] font-semibold tracking-[0.12px] uppercase",
                  label.type === "category"
                    ? "bg-[#2f6fe4] text-white"
                    : "bg-white text-[#2f6fe4]",
                )}
              >
                {label.name}
              </span>
            ))}
          </div>
        ) : null}
        <h1 className="max-w-3xl text-2xl leading-[1.35] font-bold tracking-tight text-white sm:text-4xl sm:leading-[1.3]">
          {post.title}
        </h1>
      </div>
    </div>
  );
}
