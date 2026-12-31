import { useEffect, useState } from "react";
import { useLocation, useNavigation, useSearchParams } from "react-router";
import { motion } from "motion/react";
import SortDropdown from "~/components/ui/sort-dropdown";
import { cn } from "~/lib/utils";
import type { BlogCommentResponse } from "~/types/api-client";
import {
  BLOG_COMMENT_ACTIONS,
  type BlogCommentSort,
  type BlogCommentViewer,
} from "../../types";
import BlogCommentCard from "./blog-comment-card";
import BlogCommentComposer from "./blog-comment-composer";
import BlogCommentEmpty from "./blog-comment-empty";
import { getBlogCommentIdFromHash } from "./blog-comment-highlight";
import BlogCommentSignInPrompt from "./blog-comment-sign-in-prompt";

const BODY_MAX_LENGTH = 10000;

const SORT_OPTIONS = [
  { label: "Newest", value: "newest" as BlogCommentSort },
  { label: "Oldest", value: "oldest" as BlogCommentSort },
];

interface BlogCommentsSectionProps {
  postId: string;
  comments: BlogCommentResponse[];
  total: number;
  sort: BlogCommentSort;
  viewer: BlogCommentViewer | null;
  className?: string;
}

export default function BlogCommentsSection({
  postId,
  comments,
  total,
  sort,
  viewer,
  className,
}: BlogCommentsSectionProps) {
  const location = useLocation();
  const targetCommentId = getBlogCommentIdFromHash(location.hash);
  const hasHiddenTarget =
    Boolean(targetCommentId) &&
    comments
      .slice(5)
      .some(
        (comment) =>
          comment.id === targetCommentId ||
          (comment.repliedComments ?? []).some(
            (reply) => reply.id === targetCommentId,
          ),
      );
  const [showAllComments, setShowAllComments] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigation = useNavigation();
  const isSorting = Boolean(
    navigation.location?.search &&
    new URLSearchParams(navigation.location.search).get("sortBy") !== sort,
  );

  useEffect(() => {
    if (hasHiddenTarget) setShowAllComments(true);
  }, [hasHiddenTarget, targetCommentId, sort]);

  const handleSortChange = (value: BlogCommentSort) => {
    setShowAllComments(false);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("sortBy", value);
    setSearchParams(nextParams, { replace: true, preventScrollReset: true });
  };

  const visibleComments =
    showAllComments || comments.length <= 5 ? comments : comments.slice(0, 5);

  return (
    <motion.section
      id="comments"
      // Takes focus when a deleted comment leaves no button to return to.
      tabIndex={-1}
      className={cn(
        "mt-14 flex scroll-mt-20 flex-col gap-6 border-t border-slate-200 pt-8 outline-none dark:border-white/10",
        className,
      )}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.1, ease: [0.25, 0.1, 0.25, 1] }}
    >
      <div className="flex items-center justify-between border-t pt-10">
        <h3 className="flex gap-3 text-lg font-bold text-gray-900 md:text-xl dark:text-white">
          Comments <span>({total})</span>
        </h3>
        <div className="flex items-center gap-3">
          <p className="text-sm leading-5 font-semibold text-[#595c5e]">
            Sort by:
          </p>
          <SortDropdown
            value={sort}
            onChange={handleSortChange}
            options={SORT_OPTIONS}
            className="inline-flex items-center bg-transparent text-base leading-6 font-semibold text-[#0050d4]"
          />
        </div>
      </div>

      <div
        aria-busy={isSorting}
        className={cn(
          "flex flex-col gap-6 transition-opacity",
          isSorting && "pointer-events-none opacity-50",
        )}
      >
        {viewer ? (
          <BlogCommentComposer
            fields={{ actionType: BLOG_COMMENT_ACTIONS.create, postId }}
            placeholder="Share your thoughts..."
            submitLabel="Comment"
            maxLength={BODY_MAX_LENGTH}
            onSuccess={() => setShowAllComments(true)}
          />
        ) : (
          <BlogCommentSignInPrompt />
        )}
        {visibleComments.length === 0 ? (
          <BlogCommentEmpty />
        ) : (
          visibleComments.map((comment, index) => (
            <BlogCommentCard
              key={comment.id}
              comment={comment}
              postId={postId}
              viewer={viewer}
              index={index}
            />
          ))
        )}
        {comments.length > 5 ? (
          <button
            type="button"
            onClick={() => setShowAllComments((current) => !current)}
            className="mt-1 h-10 w-fit rounded-full border border-slate-200 px-5 text-[13px] font-semibold text-slate-900 shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:text-white dark:hover:bg-white/5"
          >
            {showAllComments
              ? "See less"
              : `See all ${comments.length} comments`}
          </button>
        ) : null}
      </div>
    </motion.section>
  );
}
