import { Clock, MessageCircle } from "lucide-react";
import { Link, useLocation } from "react-router";
import AuthorCard from "~/components/author-card";
import { resolveBlogAuthor } from "~/lib/blog-author";
import { countText } from "~/lib/plural";
import { formatDate } from "~/lib/time";
import { cn } from "~/lib/utils";
import type { PublicBlogPostResponse } from "~/types/api-client";
import BlogListenButton from "./blog-listen-button";
import BlogLikeButton from "./blog-like-button";
import BlogShareButton from "./blog-share-button";

const FALLBACK_BLOG_IMAGE = "/images/hero-background-image.webp";

/**
 * The story's cover with its title laid over it, framed like the volunteer and
 * launchpad detail covers so every detail page opens the same way.
 */
export default function BlogDetailCover({
  post,
  readMinutes,
  isAuthor = false,
  commentCount,
  listenAvailable,
  onShare,
  isAuthenticated = false,
}: {
  post: PublicBlogPostResponse & { viewerLiked: boolean };
  readMinutes: number;
  isAuthor?: boolean;
  commentCount: number;
  listenAvailable: boolean;
  onShare: () => void;
  isAuthenticated?: boolean;
}) {
  const author = resolveBlogAuthor(post);
  const location = useLocation();
  const publishedAt = post.publishedAt || post.createdAt;
  const labels = [
    post.categoryName ? { name: post.categoryName, type: "category" } : null,
    post.isFeatured ? { name: "Featured", type: "featured" } : null,
  ].filter((label) => label !== null);

  return (
    <div className="flex flex-col gap-5 sm:gap-4">
      <div className="flex min-w-0 flex-col gap-2">
        {labels.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {labels.map((label) => (
              <span
                key={label.type}
                className={cn(
                  "text-[13px] font-bold tracking-[0.12px] uppercase",
                  label.type === "category"
                    ? "text-[#2f6fe4] dark:text-blue-400"
                    : "rounded-xl border border-[#2f6fe4]/20 bg-[#eff6ff] px-2.5 py-1 text-[#2f6fe4] dark:border-blue-400/20 dark:bg-blue-500/15 dark:text-blue-300",
                )}
              >
                {label.name}
              </span>
            ))}
          </div>
        ) : null}

        <h1 className="max-w-3xl text-2xl leading-[1.35] font-bold tracking-tight text-slate-900 sm:text-4xl sm:leading-[1.3] dark:text-white">
          {post.title}
        </h1>
      </div>
      <AuthorCard
        variant="inline"
        name={author.name}
        avatarKey={author.avatarKey}
        postedLabel={
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <span>{formatDate(publishedAt)}</span>
            <span aria-hidden="true">•</span>
            <Clock className="size-4" aria-hidden="true" />
            <span>{readMinutes} min read</span>
          </span>
        }
        authorId={author.id ?? undefined}
        isAuthor={isAuthor}
        actions={
          <>
            <Link
              to={{ search: location.search, hash: "#comments" }}
              aria-label={countText(commentCount, "comment")}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[16px] px-2 text-[13px] font-semibold text-slate-500 no-underline transition-colors hover:bg-[#eff3f8] hover:text-slate-600 hover:no-underline"
            >
              <MessageCircle className="size-4" />
              {commentCount > 0 ? (
                <span className="tabular-nums">{commentCount}</span>
              ) : null}
            </Link>
            <BlogLikeButton
              postId={post.id}
              likeCount={post.likeCount}
              viewerLiked={post.viewerLiked}
              isAuthenticated={isAuthenticated}
            />
            {listenAvailable ? <BlogListenButton slug={post.slug} /> : null}
            <BlogShareButton ariaLabel="Share story" onClick={onShare} />
          </>
        }
      />

      <div className="relative aspect-video min-h-80 overflow-hidden rounded-3xl bg-slate-200 sm:min-h-100 dark:bg-slate-800">
        <img
          src={post.coverImageUrl || FALLBACK_BLOG_IMAGE}
          alt={post.coverImageAlt || post.title}
          decoding="async"
          fetchPriority="high"
          className="size-full object-cover"
        />
      </div>
    </div>
  );
}
