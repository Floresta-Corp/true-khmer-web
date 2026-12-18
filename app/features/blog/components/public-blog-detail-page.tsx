import { useLoaderData } from "react-router";
import AuthorCard from "~/components/author-card";
import { AuthorAvatar } from "~/components/author-avatar";
import BackToButton from "~/components/back-to-button";
import { SanitizedHtml } from "~/components/sanitized-html";
import ShareButton from "~/components/share-button";
import { Card, CardContent } from "~/components/ui/card";
import {
  BLOG_CONTENT_EXTRA_ALLOWED_ATTRIBUTES,
  BLOG_CONTENT_EXTRA_ALLOWED_STYLES,
  BLOG_CONTENT_EXTRA_ALLOWED_TAGS,
} from "~/lib/blog-content-sanitize";
import { resolveBlogAuthor } from "~/lib/blog-author";
import { copyToClipboard } from "~/lib/clipboard";
import { formatDate } from "~/lib/time";
import type { blogDetailLoader } from "../services/blog-detail.loader";
import BlogCommentsSection from "./comment/blog-comments-section";
import BlogDetailCover from "./blog-detail-cover";
import BlogDetailSummary from "./blog-detail-summary";
import BlogLikeButton from "./blog-like-button";
import BlogListenButton from "./blog-listen-button";
import BlogRelatedPosts from "./blog-related-posts";

/* Phones open the system share sheet, where readers reach their chat apps;
   elsewhere the link is copied. */
async function shareStory(title: string) {
  const url = window.location.href;
  const touch = window.matchMedia("(pointer: coarse)").matches;

  if (touch && typeof navigator.share === "function") {
    try {
      await navigator.share({ title, url });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
  }

  await copyToClipboard(url);
}

export function PublicBlogDetailPage() {
  const {
    post,
    readMinutes,
    relatedPosts,
    comments,
    commentTotal,
    commentSort,
    viewer,
    listenAvailable,
  } = useLoaderData<typeof blogDetailLoader>();
  const author = resolveBlogAuthor(post);
  const publishedAt = post.publishedAt || post.createdAt;
  const excerpt = post.excerpt?.trim();

  return (
    // Same frame as the volunteer and launchpad detail pages.
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 sm:py-10 md:px-12 lg:px-28 dark:bg-slate-950">
      <div className="mx-auto flex w-full max-w-304 flex-col gap-8">
        <div className="flex items-center justify-between gap-4">
          <BackToButton to="/khmer-voices" />
          <div className="flex items-center gap-2">
            {listenAvailable ? <BlogListenButton slug={post.slug} /> : null}
            <BlogLikeButton
              postId={post.id}
              likeCount={post.likeCount}
              viewerLiked={post.viewerLiked}
              isAuthenticated={Boolean(viewer)}
            />
            <ShareButton
              ariaLabel="Share story"
              onClick={() => void shareStory(post.title)}
            />
          </div>
        </div>

        {/* Below xl the sidebar sits between the story and its comments, so
            the author and story facts aren't pushed past the discussion. */}
        <div className="grid gap-6 md:gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
          <section className="flex min-w-0 flex-col gap-4 xl:col-start-1">
            <figure>
              <BlogDetailCover post={post} />
              {post.coverImageCaption ? (
                <figcaption className="mt-3 px-2 text-xs text-slate-500 italic">
                  {post.coverImageCaption}
                </figcaption>
              ) : null}
            </figure>

            <Card className="rounded-3xl bg-white shadow-none dark:bg-slate-900">
              <CardContent className="p-6 sm:p-8 md:p-10">
                {/* The sidebar carries the byline on wide screens. */}
                <div className="mb-6 flex items-center gap-3 border-b border-[#e1e7ef] pb-6 xl:hidden dark:border-white/10">
                  <AuthorAvatar
                    name={author.name}
                    avatarKey={author.avatarKey}
                    className="size-10 text-sm"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#030213] dark:text-slate-100">
                      {author.name}
                    </p>
                    <p className="text-xs text-[#65758b]">
                      {formatDate(publishedAt)} • {readMinutes} min read
                    </p>
                  </div>
                </div>

                {excerpt ? (
                  <p className="mb-8 border-l-4 border-[#2f6fe4] pl-4 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                    {excerpt}
                  </p>
                ) : null}

                <SanitizedHtml
                  html={post.content}
                  className="blog-rich-text max-w-none"
                  extraAllowedTags={BLOG_CONTENT_EXTRA_ALLOWED_TAGS}
                  extraAllowedAttributes={BLOG_CONTENT_EXTRA_ALLOWED_ATTRIBUTES}
                  extraAllowedStyles={BLOG_CONTENT_EXTRA_ALLOWED_STYLES}
                />
              </CardContent>
            </Card>
          </section>

          <div className="flex flex-col gap-6 self-start xl:sticky xl:top-28 xl:col-start-2 xl:row-span-2 xl:row-start-1">
            <BlogDetailSummary
              post={post}
              readMinutes={readMinutes}
              commentTotal={commentTotal}
            />
            <AuthorCard
              name={author.name}
              avatarKey={author.avatarKey}
              postedLabel={author.role ?? "Author"}
              authorId={author.id ?? undefined}
              isAuthor={Boolean(viewer && author.id === viewer.id)}
            />
          </div>

          <Card className="min-w-0 rounded-3xl bg-white shadow-none xl:col-start-1 dark:bg-slate-900">
            <CardContent className="p-6 sm:p-8 md:p-10">
              <BlogCommentsSection
                postId={post.id}
                comments={comments}
                total={commentTotal}
                sort={commentSort}
                viewer={viewer}
                className="mt-0 border-t-0 pt-0"
              />
            </CardContent>
          </Card>
        </div>

        <BlogRelatedPosts posts={relatedPosts} />
      </div>
    </main>
  );
}
