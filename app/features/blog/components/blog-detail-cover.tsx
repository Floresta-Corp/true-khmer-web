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
    <div className="relative isolate flex min-h-80 flex-col justify-end overflow-hidden rounded-3xl bg-slate-200 p-6 sm:min-h-100 sm:p-8 dark:bg-slate-800">
      <img
        src={post.coverImageUrl || FALLBACK_BLOG_IMAGE}
        alt={post.coverImageAlt || post.title}
        decoding="async"
        fetchPriority="high"
        className="absolute inset-0 size-full object-cover"
      />

      <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/30 via-45% to-transparent to-75%" />

      <div className="relative flex min-w-0 flex-col gap-3">
        {labels.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {labels.map((label) => (
              <span
                key={label.type}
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
