import { Link } from "react-router";
import AuthorCard from "~/components/author-card";
import { countText } from "~/lib/plural";
import { formatDate } from "~/lib/time";
import type { ResolvedBlogAuthor } from "~/lib/blog-author";
import type { PublicBlogPostListingItemResponse } from "~/types/api-client";

const FALLBACK_BLOG_IMAGE = "/images/hero-background-image.webp";

interface BlogAuthorSidebarProps {
  author: ResolvedBlogAuthor;
  bio: string | null;
  /** Null when the author's story count could not be determined. */
  storyCount: number | null;
  posts: PublicBlogPostListingItemResponse[];
  isAuthor: boolean;
}

export default function BlogAuthorSidebar({
  author,
  bio,
  storyCount,
  posts,
  isAuthor,
}: BlogAuthorSidebarProps) {
  const postedLabel =
    storyCount === null
      ? (author.role ?? "Author")
      : countText(storyCount, "story", "stories");

  return (
    <AuthorCard
      variant="about"
      name={author.name}
      avatarKey={author.avatarKey}
      postedLabel={postedLabel}
      authorId={author.id ?? undefined}
      isAuthor={isAuthor}
      bio={bio}
      className="bg-[#f4f7fc]"
    >
      {posts.length > 0 ? (
        <div className="border-t border-[#dce6f7] pt-5 dark:border-white/10">
          <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">
            More from {author.name}
          </h3>
          <div className="flex flex-col gap-4">
            {posts.map((post) => (
              <Link
                key={post.id}
                to={`/khmer-voices/${post.slug}`}
                className="group grid grid-cols-[68px_minmax(0,1fr)] items-start gap-3 no-underline"
              >
                <img
                  src={post.coverImageUrl || FALLBACK_BLOG_IMAGE}
                  alt=""
                  className="h-14 w-17 rounded-xl object-cover"
                  loading="lazy"
                />
                <div className="min-w-0">
                  <p className="line-clamp-2 text-[13px] leading-[1.35] font-bold text-slate-900 group-hover:text-[#2f6fe4] dark:text-white dark:group-hover:text-blue-400">
                    {post.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {formatDate(post.publishedAt || post.createdAt)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </AuthorCard>
  );
}
