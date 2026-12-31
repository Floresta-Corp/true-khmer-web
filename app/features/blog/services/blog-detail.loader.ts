import { data, redirect } from "react-router";
import type { Route } from "project-types/blog/route/+types/blog.$slug";
import {
  getPublicBlogPostBySlug,
  getPublicBlogPosts,
} from "~/api/blog/blog-public.server";
import { GetProfileById } from "~/api/profile/profile.server";
import { getBlogComments } from "~/api/blog/blog-comment.server";
import { isListenAvailable } from "~/api/tts/tts.server";
import { resolveBlogAuthor } from "~/lib/blog-author";
import { readingMinutes } from "~/lib/reading-time";
import {
  ProtectedApiError,
  readOptional,
} from "~/lib/server/api-client.server";
import { requestWithSetCookie } from "~/lib/server/route-guards.server";
import { getUser } from "~/lib/server/session.server";
import type {
  PublicBlogPostListingItemResponse,
  PublicBlogPostResponse,
} from "~/types/api-client";
import { parseBlogCommentSort, type BlogCommentViewer } from "../types";

export function headers({ loaderHeaders }: Route.HeadersArgs) {
  const responseHeaders = new Headers({
    // The document response includes app-layout's SSR'd navbar, which is
    // per-user. A shared cache (Vercel's CDN) keys on URL only, so any
    // `public`/`s-maxage` value here serves one visitor's account to everyone.
    "Cache-Control": "private, no-cache, no-store, must-revalidate",
  });

  for (const cookie of loaderHeaders.getSetCookie()) {
    responseHeaders.append("Set-Cookie", cookie);
  }

  return responseHeaders;
}

function toCommentViewer(
  user: Awaited<ReturnType<typeof getUser>>,
): BlogCommentViewer | null {
  if (!user) return null;

  const avatarKey =
    ("profile" in user ? user.profile?.avatarKey : null) ?? user.image ?? null;

  return { id: user.id, name: user.name, avatarKey };
}

/** `GET /v1/blog/public/posts` rejects a `pageSize` above 50. */
const AUTHOR_POSTS_PAGE_SIZE = 50;
/** Bound the catalog scan so a story view never fans out across every page. */
const AUTHOR_POSTS_MAX_PAGES = 3;
const AUTHOR_POSTS_LIMIT = 3;
/** The sidebar is optional; the story must not wait on it forever. */
const AUTHOR_SIDEBAR_TIMEOUT_MS = 1_500;

interface AuthorSidebarData {
  authorBio: string | null;
  authorPosts: PublicBlogPostListingItemResponse[];
  authorStoryCount: number | null;
}

/** Rejects if `promise` has not settled in time. Does not cancel its request. */
async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timed out after ${ms} ms`)), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

async function readForSidebar<T>(
  label: string,
  read: Promise<T>,
): Promise<T | null> {
  try {
    return await withTimeout(read, AUTHOR_SIDEBAR_TIMEOUT_MS);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(
      `[blog] ${label} unavailable; rendering without it: ${reason}`,
    );
    return null;
  }
}

async function getAuthorStories(
  request: Request,
  authorId: string,
  currentPostId: string,
) {
  const readPage = (page: number) =>
    getPublicBlogPosts(request, {
      page,
      pageSize: AUTHOR_POSTS_PAGE_SIZE,
      sort: "newest",
    });

  const firstPage = await readPage(1);
  const totalPages = Math.max(1, firstPage.data.meta.totalPages);
  const lastPage = Math.min(totalPages, AUTHOR_POSTS_MAX_PAGES);
  const remainingPages = await Promise.all(
    Array.from({ length: lastPage - 1 }, (_, index) =>
      readOptional("author blog posts", () => readPage(index + 2)),
    ),
  );

  const pages = [firstPage, ...remainingPages];
  const otherPosts = pages
    .flatMap((page) => page?.data.data ?? [])
    .filter(
      (listingPost) =>
        listingPost.id !== currentPostId &&
        // Same byline rule as the story: a typed name is not this account.
        resolveBlogAuthor(listingPost).id === authorId,
    );
  const scannedAllPages =
    totalPages <= AUTHOR_POSTS_MAX_PAGES && pages.every(Boolean);

  return {
    posts: otherPosts.slice(0, AUTHOR_POSTS_LIMIT),
    storyCount: scannedAllPages ? otherPosts.length + 1 : null,
  };
}

async function getAuthorSidebarData(
  request: Request,
  post: PublicBlogPostResponse,
): Promise<AuthorSidebarData> {
  const authorId = resolveBlogAuthor(post).id;
  const [profile, stories] = authorId
    ? await Promise.all([
        readForSidebar("author profile", GetProfileById(request, authorId)),
        readForSidebar(
          "author stories",
          getAuthorStories(request, authorId, post.id),
        ),
      ])
    : [null, null];

  return {
    authorBio: profile?.data.access.profile
      ? profile.data.profile.profile.bio
      : null,
    authorPosts: stories?.posts ?? [],
    authorStoryCount: stories?.storyCount ?? null,
  };
}

export async function blogDetailLoader({ request, params }: Route.LoaderArgs) {
  const slug = params.slug;
  if (!slug) {
    throw redirect("/khmer-voices");
  }

  const commentSort = parseBlogCommentSort(
    new URL(request.url).searchParams.get("sortBy"),
  );

  try {
    const result = await getPublicBlogPostBySlug(request, slug);
    // If the post read refreshed the session, reuse its new access token so the
    // next reads do not each refresh again.
    const sessionRequest = requestWithSetCookie(request, result.setCookie);
    const [user, commentsResult, authorSidebar] = await Promise.all([
      getUser(sessionRequest),
      readOptional("blog comments", () =>
        getBlogComments(sessionRequest, result.data.post.id, commentSort),
      ),
      getAuthorSidebarData(sessionRequest, result.data.post),
    ]);
    // The sidebar's cookie is left out on purpose: if its refresh fails, that
    // cookie clears the session, and optional data must not sign the viewer out.
    // Dropping a good one is safe, as the API does not rotate refresh tokens.
    const setCookie = commentsResult?.setCookie ?? result.setCookie;

    return data(
      {
        post: result.data.post,
        // Counted once here so server and browser render the same number.
        readMinutes: readingMinutes(result.data.post.content),
        relatedPosts: result.data.relatedPosts,
        comments: commentsResult?.data.comments ?? [],
        commentTotal: commentsResult?.data.total ?? 0,
        commentSort,
        viewer: toCommentViewer(user),
        listenAvailable: isListenAvailable(),
        authorBio: authorSidebar.authorBio,
        authorPosts: authorSidebar.authorPosts,
        authorStoryCount: authorSidebar.authorStoryCount,
      },
      setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
    );
  } catch (error) {
    if (error instanceof ProtectedApiError && error.status === 404) {
      throw redirect("/khmer-voices");
    }
    throw error;
  }
}
