import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { MessageCircle } from "lucide-react";
import { useLocation } from "react-router";
import CommentFormDialog from "~/components/comment-form-dialog";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "~/components/ui/accordion";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import type { BlogCommentResponse } from "~/types/api-client";
import { BLOG_COMMENT_ACTIONS, type BlogCommentViewer } from "../../types";
import BlogCommentAuthor from "./blog-comment-author";
import BlogCommentBody from "./blog-comment-body";
import BlogCommentOwnerActions from "./blog-comment-owner-actions";
import BlogCommentReplies from "./blog-comment-replies";
import {
  getBlogCommentIdFromHash,
  highlightBlogCommentClassName,
} from "./blog-comment-highlight";

interface BlogCommentCardProps {
  comment: BlogCommentResponse;
  postId: string;
  viewer: BlogCommentViewer | null;
  index?: number;
}

export default function BlogCommentCard({
  comment,
  postId,
  viewer,
  index = 0,
}: BlogCommentCardProps) {
  const location = useLocation();
  const targetCommentId = getBlogCommentIdFromHash(location.hash);
  const replies = comment.repliedComments ?? [];
  const containsTargetReply = replies.some(
    (reply) => reply.id === targetCommentId,
  );
  const [accordionValue, setAccordionValue] = useState<string | undefined>(
    containsTargetReply ? "replies" : undefined,
  );
  const cardRef = useRef<HTMLElement>(null);
  const isHighlighted = targetCommentId === comment.id;
  const [showAnimation, setShowAnimation] = useState(false);
  const replyCount = comment.replyCount;
  const isOwner = Boolean(viewer) && viewer?.id === comment.author.id;
  const replyLabel = replyCount === 1 ? "reply" : "replies";

  useEffect(() => {
    if (containsTargetReply) setAccordionValue("replies");
  }, [containsTargetReply]);

  useEffect(() => {
    if (!isHighlighted || !cardRef.current) return;

    const scrollTimer = window.setTimeout(() => {
      cardRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 100);
    setShowAnimation(true);
    const animationTimer = window.setTimeout(
      () => setShowAnimation(false),
      1500,
    );

    return () => {
      window.clearTimeout(scrollTimer);
      window.clearTimeout(animationTimer);
    };
  }, [isHighlighted]);

  return (
    <Accordion
      type="single"
      collapsible
      className="w-full"
      value={accordionValue}
      onValueChange={setAccordionValue}
    >
      <AccordionItem value="replies" className="border-none">
        <motion.article
          ref={cardRef}
          id={comment.id}
          className={cn(
            "z-10 flex flex-col gap-2 py-3",
            showAnimation && highlightBlogCommentClassName,
          )}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.32,
            delay: index * 0.06,
            ease: [0.25, 0.1, 0.25, 1],
          }}
        >
          <div className="flex w-full items-start justify-between gap-2">
            <BlogCommentAuthor comment={comment} isOwner={isOwner} />
            {isOwner && comment.status !== "SUSPENDED" ? (
              <BlogCommentOwnerActions comment={comment} label="comment" />
            ) : null}
          </div>

          <div className="pl-13">
            <BlogCommentBody
              comment={comment}
              label="comment"
              className="text-sm leading-6 text-slate-800 dark:text-slate-200"
            />

            <div className="mt-2 flex items-center gap-4">
              {replyCount > 0 ? (
                <AccordionTrigger className="inline-flex flex-none items-center gap-1.5 py-0 text-slate-500 hover:text-slate-700 hover:no-underline [&>svg:last-child]:hidden">
                  <MessageCircle className="size-4" />
                  <span className="text-[13px] font-medium">
                    {replyCount} {replyLabel}
                  </span>
                </AccordionTrigger>
              ) : null}

              <CommentFormDialog
                entityLabel="reply"
                isAuthenticated={Boolean(viewer)}
                placeholder="Share your thoughts on this comment..."
                fields={{
                  actionType: BLOG_COMMENT_ACTIONS.create,
                  postId,
                  replyToComment: comment.id,
                }}
                onSuccess={() => setAccordionValue("replies")}
                trigger={
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-auto cursor-pointer p-0 text-[13px] leading-5 font-semibold text-slate-900 hover:bg-transparent hover:text-[#2f6fe4] dark:text-slate-100"
                  >
                    Reply
                  </Button>
                }
              />
            </div>
          </div>
        </motion.article>

        {replies.length > 0 ? (
          <AccordionContent className="pl-13">
            <BlogCommentReplies replies={replies} viewer={viewer} />
          </AccordionContent>
        ) : null}
      </AccordionItem>
    </Accordion>
  );
}
