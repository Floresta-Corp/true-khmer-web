import { Clock, EllipsisVertical, Flag, MessageCircle } from "lucide-react";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import AuthorCard from "~/components/author-card";
import { Button } from "~/components/ui/button";
import { resolveBlogAuthor } from "~/lib/blog-author";
import { formatDate } from "~/lib/time";
import { cn } from "~/lib/utils";
import type {
  GetReportingTypesResponse,
  PublicBlogPostResponse,
} from "~/types/api-client";
import BlogListenButton from "./blog-listen-button";
import BlogShareButton from "./blog-share-button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "~/components/ui/dropdown-menu";
import VolunteerReportDialog from "~/features/volunteer/components/dialog/volunteer-report-dialog";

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
  reportReasons,
}: {
  post: PublicBlogPostResponse;
  readMinutes: number;
  isAuthor?: boolean;
  commentCount: number;
  listenAvailable: boolean;
  onShare: () => void;
  isAuthenticated?: boolean;
  reportReasons?: GetReportingTypesResponse | null;
}) {
  const author = resolveBlogAuthor(post);
  const publishedAt = post.publishedAt || post.createdAt;
  const navigate = useNavigate();
  const location = useLocation();
  const [reportOpen, setReportOpen] = useState(false);
  const redirectTo = `${location.pathname}${location.search}`;
  const reportReasonOptions =
    reportReasons?.reportingTypes.map((reason) => ({
      id: reason.id,
      reason: reason.type,
    })) ?? [];
  const labels = [
    post.categoryName ? { name: post.categoryName, type: "category" } : null,
    post.isFeatured ? { name: "Featured", type: "featured" } : null,
  ].filter((label) => label !== null);

  const handleReport = () => {
    if (!isAuthenticated) {
      navigate(`/login?redirectTo=${encodeURIComponent(redirectTo)}`);
      return;
    }
    setReportOpen(true);
  };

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
            <a
              href="#comments"
              aria-label={`${commentCount} comments`}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[16px] px-2 text-[13px] font-semibold text-slate-500 no-underline transition-colors hover:bg-[#eff3f8] hover:text-slate-600 hover:no-underline"
            >
              <MessageCircle className="size-4" />
              {commentCount > 0 ? (
                <span className="tabular-nums">{commentCount}</span>
              ) : null}
            </a>
            {listenAvailable ? <BlogListenButton slug={post.slug} /> : null}
            <BlogShareButton ariaLabel="Share story" onClick={onShare} />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="More options"
                  className="size-8.75 cursor-pointer rounded-[16px] border-0 bg-[#f8fafb] text-[#9eacc0] hover:bg-[#eff3f8] hover:text-[#65758b]"
                >
                  <EllipsisVertical className="size-4.5 md:size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuItem
                  onSelect={(event) => {
                    // Keep Radix from returning focus to the menu trigger while the
                    // report dialog is mounting, which would steal focus from it.
                    event.preventDefault();
                    handleReport();
                  }}
                  className="cursor-pointer gap-2"
                >
                  <Flag className="size-4.5 md:size-4" />
                  Report
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {isAuthenticated && (
              <VolunteerReportDialog
                opportunityId={post.id}
                title={post.title}
                isAuthenticated={isAuthenticated}
                reportReasons={reportReasonOptions}
                open={reportOpen}
                onOpenChange={setReportOpen}
              />
            )}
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
