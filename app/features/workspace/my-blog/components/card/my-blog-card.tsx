import { Link } from "~/lib/i18n/navigation";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import { formatDate } from "~/lib/time";
import type { BlogPostSummaryResponse } from "~/types/api-client";
import { resolveBlogAuthor } from "~/lib/blog-author";
import { BLOG_STATUS_LABELS, BLOG_STATUS_STYLES } from "~/lib/blog-status";
import { isEditableBlogStatus } from "../../types";

const GHOST_BUTTON_CLASS =
  "rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white";

interface MyBlogCardProps {
  post: BlogPostSummaryResponse;
  onWithdraw: () => void;
  onUnpublish: () => void;
  onDelete: () => void;
}

export function MyBlogCard({
  post,
  onWithdraw,
  onUnpublish,
  onDelete,
}: MyBlogCardProps) {
  const author = resolveBlogAuthor(post);
  const statusStyle = BLOG_STATUS_STYLES[post.status];
  const isEditable = isEditableBlogStatus(post.status);
  const editorHref = `/workspace/khmer-voices/${post.id}/edit`;

  return (
    <Card className="relative h-full min-w-0 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm transition-colors hover:border-slate-200 sm:p-5 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none dark:hover:border-slate-700">
      <div className="flex h-full min-w-0 flex-col gap-4 md:flex-row md:items-stretch">
        {post.coverImageUrl ? (
          <img
            src={post.coverImageUrl}
            alt={post.coverImageAlt || post.title}
            className="aspect-video w-full shrink-0 self-stretch rounded-xl object-cover md:aspect-auto md:h-auto md:min-h-44 md:w-56 xl:w-44 2xl:w-52"
          />
        ) : (
          <div className="flex aspect-video w-full shrink-0 flex-col items-center justify-center self-stretch rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 text-center text-slate-400 md:aspect-auto md:h-auto md:min-h-44 md:w-56 xl:w-44 2xl:w-52 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-500">
            <div className="text-sm font-medium">No cover image</div>
            <div className="mt-1 text-xs">
              Add a hero image to improve the card preview.
            </div>
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="mb-2.5 flex flex-wrap gap-2">
            <Badge
              variant="outline"
              className={`gap-1.5 rounded-lg px-2 py-1 text-[10px] font-bold tracking-wider uppercase ${statusStyle.badge}`}
            >
              <span className={`size-1.5 rounded-full ${statusStyle.dot}`} />
              {BLOG_STATUS_LABELS[post.status]}
            </Badge>
            {post.categoryId ? (
              <Badge
                variant="outline"
                className="rounded-lg border-amber-200 bg-amber-50 px-2 py-1 text-[10px] font-bold tracking-wider text-amber-700 uppercase dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
              >
                {post.categoryName || "Unknown Category"}
              </Badge>
            ) : null}
            {post.isFeatured ? (
              <Badge
                variant="outline"
                className="rounded-lg border-blue-200 bg-blue-50 px-2 py-1 text-[10px] font-bold tracking-wider text-blue-700 uppercase dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300"
              >
                Featured on Blog
              </Badge>
            ) : null}
          </div>
          <h2
            className="line-clamp-2 text-xl leading-tight font-semibold break-words text-(--blog-secondary) sm:text-2xl dark:text-blue-300"
            title={post.title}
          >
            <Link
              to={editorHref}
              className="rounded-sm after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {post.title}
            </Link>
          </h2>
          <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600 sm:text-base dark:text-slate-300">
            {post.excerpt}
          </p>
          {post.status === "REJECTED" && post.moderation.rejectionReason ? (
            <p className="mt-3 line-clamp-2 rounded-lg bg-rose-50 px-3 py-2 text-sm leading-6 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
              {post.moderation.rejectionReason}
            </p>
          ) : null}
          <div className="mt-3 text-sm break-words text-slate-500 dark:text-slate-400">
            {author.name}
            {" • "}
            {formatDate(post.publishedAt || post.updatedAt)}
          </div>
          <div className="relative z-10 mt-4 flex flex-wrap gap-2">
            {post.status === "PUBLISHED" ? (
              <Button asChild variant="ghost" className={GHOST_BUTTON_CLASS}>
                <Link to={`/khmer-voices/${post.slug}`}>View</Link>
              </Button>
            ) : null}

            <Button
              asChild
              className={
                isEditable
                  ? "rounded-lg bg-blue-600 text-white hover:bg-blue-700 dark:bg-blue-600 dark:text-white dark:hover:bg-blue-500"
                  : GHOST_BUTTON_CLASS
              }
              variant={isEditable ? "default" : "ghost"}
            >
              <Link to={editorHref}>{isEditable ? "Edit" : "Open"}</Link>
            </Button>

            {post.status === "PENDING_REVIEW" ? (
              <Button
                type="button"
                variant="ghost"
                onClick={onWithdraw}
                className="rounded-lg border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 hover:text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-900/50"
              >
                Withdraw
              </Button>
            ) : null}

            {post.status === "PUBLISHED" ? (
              <Button
                type="button"
                variant="ghost"
                onClick={onUnpublish}
                className="rounded-lg border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 hover:text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-900/50"
              >
                Unpublish
              </Button>
            ) : (
              <Button
                type="button"
                variant="ghost"
                onClick={onDelete}
                className="rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 hover:text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-900/50 dark:hover:text-rose-200"
              >
                Delete
              </Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
