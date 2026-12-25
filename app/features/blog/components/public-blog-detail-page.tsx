import { useLoaderData } from "react-router";
import { SanitizedHtml } from "~/components/sanitized-html";
import {
  BLOG_CONTENT_EXTRA_ALLOWED_ATTRIBUTES,
  BLOG_CONTENT_EXTRA_ALLOWED_STYLES,
  BLOG_CONTENT_EXTRA_ALLOWED_TAGS,
} from "~/lib/blog-content-sanitize";
import { resolveBlogAuthor } from "~/lib/blog-author";
import { copyToClipboard } from "~/lib/clipboard";
import type { blogDetailLoader } from "../services/blog-detail.loader";
import BlogCommentsSection from "./comment/blog-comments-section";
import BlogAuthorSidebar from "./blog-author-sidebar";
import BlogBackButton from "./blog-back-button";
import BlogDetailCover from "./blog-detail-cover";
import BlogLikeButton from "./blog-like-button";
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
    authorBio,
    authorPosts,
    authorStoryCount,
    reportReasons,
  } = useLoaderData<typeof blogDetailLoader>();
  const author = resolveBlogAuthor(post);
  const excerpt = post.excerpt?.trim();

  return (
    // Same frame as the volunteer and launchpad detail pages.
    <main className="min-h-screen px-4 py-8 sm:px-6 sm:py-10 md:px-12 lg:px-28">
      <div className="mx-auto flex w-full max-w-304 flex-col gap-8">
        <div className="flex items-center justify-between gap-4">
          <BlogBackButton to="/khmer-voices" />
        </div>

        {/* Below xl the sidebar sits between the story and its comments, so
            the author and story facts aren't pushed past the discussion. */}
        <div className="grid gap-6 md:gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
          <section className="flex min-w-0 flex-col gap-4 xl:col-start-1">
            <figure>
              <BlogDetailCover
                post={post}
                readMinutes={readMinutes}
                isAuthor={Boolean(viewer && author.id === viewer.id)}
                commentCount={commentTotal}
                listenAvailable={listenAvailable}
                onShare={() => void shareStory(post.title)}
                isAuthenticated={Boolean(viewer)}
                reportReasons={reportReasons}
              />
              {post.coverImageCaption ? (
                <figcaption className="mt-3 px-2 text-xs text-slate-500 italic">
                  {post.coverImageCaption}
                </figcaption>
              ) : null}
            </figure>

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
          </section>

          <div className="flex flex-col gap-6 self-start xl:sticky xl:top-28 xl:col-start-2 xl:row-span-2 xl:row-start-1">
            <BlogAuthorSidebar
              author={author}
              bio={authorBio}
              storyCount={authorStoryCount}
              posts={authorPosts}
              isAuthor={Boolean(viewer && author.id === viewer.id)}
            />
          </div>

          <BlogCommentsSection
            postId={post.id}
            comments={comments}
            total={commentTotal}
            sort={commentSort}
            viewer={viewer}
            className="mt-0 border-t-0 pt-0"
          />
        </div>

        <BlogRelatedPosts posts={relatedPosts} />
      </div>
    </main>
  );
}
