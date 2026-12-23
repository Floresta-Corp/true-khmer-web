import { Calendar } from "lucide-react";
import { Link } from "react-router";
import { AuthorAvatar } from "~/components/author-avatar";
import { resolveBlogAuthor } from "~/lib/blog-author";
import { formatDate } from "~/lib/time";
import { cn } from "~/lib/utils";
import type { PublicBlogPostListingItemResponse } from "~/types/api-client";

const FALLBACK_BLOG_IMAGE = "/images/hero-background-image.webp";

type Post = PublicBlogPostListingItemResponse;

/** Card shell shared by every Khmer Voices story card: lift and tint on hover. */
export const STORY_CARD_FRAME =
  "group overflow-hidden rounded-[20px] border border-[#E5E7EB] bg-white transition-[translate,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(.4,0,.2,1)] hover:-translate-y-1.5 hover:border-[#C9DBFF] hover:bg-[#F4F8FF] hover:shadow-[0_14px_28px_rgba(14,38,82,0.10)] focus-visible:ring-2 focus-visible:ring-[#174FB4] focus-visible:ring-offset-2 focus-visible:outline-none motion-reduce:translate-y-0 motion-reduce:transition-none";

export function StoryCover({
  post,
  className,
  eager = false,
}: {
  post: Post;
  className?: string;
  eager?: boolean;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-[#F5F6F8]", className)}>
      <img
        src={post.coverImageUrl || FALLBACK_BLOG_IMAGE}
        alt={post.coverImageAlt || ""}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        className="absolute inset-0 size-full object-cover"
      />
    </div>
  );
}

export function StoryCategory({ post }: { post: Post }) {
  if (!post.categoryName) return null;
  return (
    <p className="mb-2 text-xs font-semibold tracking-[0.06em] text-[#174FB4] uppercase">
      {post.categoryName}
    </p>
  );
}

/** Date, a hairline, then the author's avatar and name. */
export function StoryMeta({ post }: { post: Post }) {
  const author = resolveBlogAuthor(post);

  return (
    <div className="mt-auto flex items-center gap-3 pt-1 text-xs text-[#9A9AB0]">
      <span className="inline-flex shrink-0 items-center gap-1.5">
        <Calendar className="size-3.75" strokeWidth={1.8} aria-hidden />
        {formatDate(post.publishedAt || post.createdAt)}
      </span>
      <span aria-hidden className="h-4 w-px shrink-0 bg-[#E5E7EB]" />
      <span className="flex min-w-0 items-center gap-2">
        <AuthorAvatar
          name={author.name}
          avatarKey={author.avatarKey}
          className="size-5.5 bg-[#F5F6F8] text-[10px]"
        />
        <span className="truncate">{author.name}</span>
      </span>
    </div>
  );
}

/** Card in the "All stories" grid. */
export function BlogStoryCard({ post }: { post: Post }) {
  return (
    <Link
      to={`/khmer-voices/${post.slug}`}
      className={cn(STORY_CARD_FRAME, "flex h-full flex-col")}
    >
      <StoryCover post={post} className="h-47.5 shrink-0" />
      <div className="flex flex-1 flex-col px-5.5 pt-5.5 pb-5">
        <StoryCategory post={post} />
        <h3 className="mb-2.5 line-clamp-2 text-lg leading-[1.35] font-bold text-[#1A1A2E]">
          {post.title}
        </h3>
        {post.previewText ? (
          <p className="mb-4 line-clamp-2 text-sm leading-[1.55] text-[#9A9AB0]">
            {post.previewText}
          </p>
        ) : null}
        <StoryMeta post={post} />
      </div>
    </Link>
  );
}
