import { Link, useLoaderData } from "react-router";
import { Share2 } from "lucide-react";
import IconButton from "~/components/icon-button";
import { SanitizedHtml } from "~/components/sanitized-html";
import {
  BLOG_CONTENT_EXTRA_ALLOWED_ATTRIBUTES,
  BLOG_CONTENT_EXTRA_ALLOWED_STYLES,
  BLOG_CONTENT_EXTRA_ALLOWED_TAGS,
} from "~/lib/blog-content-sanitize";
import { AuthorAvatar } from "~/components/author-avatar";
import { resolveBlogAuthor } from "~/lib/blog-author";
import { formatDate } from "~/lib/time";
import { copyToClipboard } from "~/lib/clipboard";
import type { blogDetailLoader } from "../services/blog-detail.loader";
import BackToButton from "~/components/back-to-button";
import BlogCommentsSection from "./comment/blog-comments-section";
import BlogLikeButton from "./blog-like-button";
import BlogListenButton from "./blog-listen-button";

export function PublicBlogDetailPage() {
  const {
    post,
    relatedPosts,
    comments,
    commentTotal,
    commentSort,
    viewer,
    listenAvailable,
  } = useLoaderData<typeof blogDetailLoader>();
  const author = resolveBlogAuthor(post);
  function handleShare() {
    copyToClipboard(window.location.href);
  }

  return (
    <main className="bg-white font-sans dark:bg-slate-950">
      {/* Same frame as the forum question page: one column, same width,
          same top spacing and back link, on every screen size. */}
      <div className="mx-auto w-full max-w-4xl px-4 pt-8 pb-10 lg:px-2">
        <div className="mb-8">
          <BackToButton to="/khmer-voices" />
        </div>

        {post.coverImageUrl ? (
          <figure className="relative overflow-hidden rounded-[16px] shadow-[0_10px_30px_rgba(15,23,42,0.08)] sm:rounded-xl">
            <img
              src={post.coverImageUrl}
              alt={post.coverImageAlt || post.title}
              decoding="async"
              className="aspect-video w-full object-cover sm:aspect-2/1"
            />
            {post.coverImageCaption ? (
              <figcaption className="bg-white px-5 py-3 text-center text-xs text-slate-500 italic dark:bg-slate-950 dark:text-slate-400">
                {post.coverImageCaption}
              </figcaption>
            ) : null}
          </figure>
        ) : null}

        {post.isFeatured || post.tags.length > 0 ? (
          <div className="mt-6 flex flex-wrap gap-2 sm:mt-8">
            {post.isFeatured ? (
              <span className="rounded-full bg-[#d5e2fa] px-4 py-1.5 text-[10px] font-semibold tracking-[0.5px] text-[#1C5DD4] uppercase">
                Featured
              </span>
            ) : null}
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-[#d5e2fa] px-4 py-1.5 text-[10px] font-semibold tracking-[0.5px] text-[#1C5DD4] uppercase"
              >
                {tag}
              </span>
            ))}
          </div>
        ) : null}

        <h1
          className={`${post.isFeatured || post.tags.length > 0 ? "mt-4" : "mt-6 sm:mt-8"} text-[28px] leading-[1.15] font-semibold tracking-tight text-[#243d95] sm:text-[40px] sm:leading-[1.1] dark:text-slate-100`}
        >
          {post.title}
        </h1>

        <div className="mt-6 flex items-end justify-between gap-4 border-t border-slate-200 pt-5 dark:border-white/10">
          <div className="flex items-center gap-3">
            {author.avatarKey ? (
              <AuthorAvatar
                name={author.name}
                avatarKey={author.avatarKey}
                className="h-10 w-10"
              />
            ) : null}
            <div>
              <p className="text-[14px] font-medium text-slate-900 dark:text-slate-100">
                {author.name}
              </p>
              <p className="mt-1 text-[12px] text-slate-500">
                {author.role ? `${author.role} • ` : ""}
                {formatDate(post.publishedAt || post.createdAt)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {listenAvailable && <BlogListenButton slug={post.slug} />}
            <BlogLikeButton
              postId={post.id}
              likeCount={post.likeCount}
              viewerLiked={post.viewerLiked}
              isAuthenticated={Boolean(viewer)}
            />
            <IconButton
              icon={<Share2 className="size-5 md:size-4" />}
              ariaLabel="Share post"
              onClick={handleShare}
            />
          </div>
        </div>

        <article className="mt-8">
          <SanitizedHtml
            html={post.content}
            className="blog-rich-text max-w-none"
            extraAllowedTags={BLOG_CONTENT_EXTRA_ALLOWED_TAGS}
            extraAllowedAttributes={BLOG_CONTENT_EXTRA_ALLOWED_ATTRIBUTES}
            extraAllowedStyles={BLOG_CONTENT_EXTRA_ALLOWED_STYLES}
          />
        </article>

        <BlogCommentsSection
          postId={post.id}
          comments={comments}
          total={commentTotal}
          sort={commentSort}
          viewer={viewer}
        />
      </div>

      {/* Recommendations use the full site width, like the Khmer Voices list. */}
      {relatedPosts.length > 0 ? (
        <div className="site-container pb-14 lg:pb-16">
          <section className="mt-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-[32px] font-semibold tracking-tight text-[#243d95] dark:text-slate-100">
                  Recommended for You
                </h2>
                <p className="mt-2 text-[14px] text-slate-500">
                  More stories from the community
                </p>
              </div>
              <Link
                to="/khmer-voices"
                className="text-[12px] font-semibold text-[#0082e1] hover:underline"
              >
                View all stories +
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
              {relatedPosts.map((relatedPost) => (
                <Link
                  key={relatedPost.id}
                  to={`/khmer-voices/${relatedPost.slug}`}
                  className="group block overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_10px_30px_rgba(15,23,42,0.04)] transition-transform duration-200 hover:-translate-y-1 hover:border-[#1c97d4]/30 dark:border-white/10 dark:bg-slate-950"
                >
                  <img
                    src={
                      relatedPost.coverImageUrl ||
                      "/images/hero-background-image.webp"
                    }
                    alt={relatedPost.coverImageAlt || relatedPost.title}
                    className="h-51.5 w-full object-cover"
                  />
                  <div className="px-8 pt-6 pb-8">
                    <h3 className="text-xl leading-tight font-semibold tracking-tight text-[#243d95] transition-colors group-hover:text-blue-500 dark:text-slate-100">
                      {relatedPost.title}
                    </h3>
                    <p className="mt-4 line-clamp-3 text-[14px] leading-5 text-slate-600 dark:text-slate-400">
                      {relatedPost.excerpt}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </div>
      ) : null}
    </main>
  );
}
