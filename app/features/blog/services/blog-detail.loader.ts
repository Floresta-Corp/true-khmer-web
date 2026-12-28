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
  setCookie: string | undefined;
}

class SidebarTimeoutError extends Error {}

function emptyAuthorSidebar(): AuthorSidebarData {
  return {
    authorBio: null,
    authorPosts: [],
    authorStoryCount: null,
    setCookie: undefined,
  };
}

/** Rejects if `promise` has not settled in time. Does not cancel its request. */
async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new SidebarTimeoutError(`Timed out after ${ms} ms`)),
      ms,
    );
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

async function getAuthorSidebarData(
  request: Request,
  post: PublicBlogPostResponse,
): Promise<AuthorSidebarData> {
  const authorId = resolveBlogAuthor(post).id;
  if (!authorId) {
    return emptyAuthorSidebar();
  }

  const profilePromise = (async () => {
    let authorBio: string | null = null;
    let setCookie: string | undefined;
    try {
      const profileResult = await GetProfileById(request, authorId);
      setCookie = profileResult.setCookie;
      if (profileResult.data.access.profile) {
        authorBio = profileResult.data.profile.profile.bio;
      }
    } catch (error) {
      if (error instanceof ProtectedApiError) {
        console.warn(
          `[api] public author profile ${authorId} unavailable (${error.status}); rendering without author bio`,
        );
      } else {
        throw error;
      }
    }
    return { authorBio, setCookie };
  })();

  const listingPromise = (async () => {
    const authorPosts: PublicBlogPostListingItemResponse[] = [];
    let authorStoryCount: number | null = null;

    const collect = (posts: PublicBlogPostListingItemResponse[]) => {
      for (const listingPost of posts) {
        if (
          resolveBlogAuthor(listingPost).id === authorId &&
          listingPost.id !== post.id
        ) {
          authorPosts.push(listingPost);
        }
      }
    };

    const firstPage = await readOptional("author blog posts", () =>
      getPublicBlogPosts(request, {
        page: 1,
        pageSize: AUTHOR_POSTS_PAGE_SIZE,
        sort: "newest",
      }),
    );

    if (firstPage) {
      collect(firstPage.data.data);
      const totalPages = Math.max(1, firstPage.data.meta.totalPages);
      const lastPage = Math.min(totalPages, AUTHOR_POSTS_MAX_PAGES);
      let scannedAllPages = totalPages <= AUTHOR_POSTS_MAX_PAGES;

      if (lastPage > 1) {
        const remainingPages = await Promise.all(
          Array.from({ length: lastPage - 1 }, (_, index) =>
            readOptional("author blog posts", () =>
              getPublicBlogPosts(request, {
                page: index + 2,
                pageSize: AUTHOR_POSTS_PAGE_SIZE,
                sort: "newest",
              }),
            ),
          ),
        );
        for (const pageResult of remainingPages) {
          if (pageResult) {
            collect(pageResult.data.data);
          } else {
            scannedAllPages = false;
          }
        }
      }

      if (scannedAllPages) {
        authorStoryCount = authorPosts.length + 1;
      }
    }

    return {
      authorPosts: authorPosts.slice(0, AUTHOR_POSTS_LIMIT),
      authorStoryCount,
    };
  })();

  // Profile and listings are independent; start both before awaiting either.
  const [profile, listing] = await Promise.all([
    profilePromise,
    listingPromise,
  ]);

  return {
    authorBio: profile.authorBio,
    authorPosts: listing.authorPosts,
    authorStoryCount: listing.authorStoryCount,
    setCookie: profile.setCookie,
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
    // If the post read refreshed the session, the next read must use the new
    // tokens: replaying the rotated refresh token would sign the viewer out.
    const sessionRequest = requestWithSetCookie(request, result.setCookie);
    const [user, commentsResult, authorSidebar] = await Promise.all([
      getUser(sessionRequest),
      readOptional("blog comments", () =>
        getBlogComments(sessionRequest, result.data.post.id, commentSort),
      ),
      withTimeout(
        getAuthorSidebarData(sessionRequest, result.data.post),
        AUTHOR_SIDEBAR_TIMEOUT_MS,
      ).catch((error) => {
        if (error instanceof SidebarTimeoutError) {
          console.warn(
            `[blog] author sidebar timed out for post ${result.data.post.id}; rendering without it`,
          );
          return emptyAuthorSidebar();
        }
        throw error;
      }),
    ]);
    const setCookie =
      authorSidebar.setCookie ?? commentsResult?.setCookie ?? result.setCookie;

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
        listenAvailable: isListenAvailable() || import.meta.env.DEV,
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
