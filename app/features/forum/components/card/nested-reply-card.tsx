import { Pencil, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import AnswerVoteComponent from "../answer-vote-component";
import { Button } from "~/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { getInitials } from "~/routes/onboarding/domain/profile/profile-utils";
import { resolveImageURL, cn } from "~/lib/utils";
import type { AnswerResponse } from "~/types/api-client";
import { formatMinutesOrHoursAgo } from "~/lib/time";
import AddAnswerDialog from "../dialog/add-answer-dialog";
import DeleteAnswerDialog from "../dialog/delete-answer-dialog";
import { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router";
import SlideToLeftHoverAnimation from "~/components/slide-to-left-hover-animation";
import ForumReportDialog, {
  ReportDialogType,
  type ReportReasonData,
} from "../dialog/forum-report-dialog";
import { highlightAnswerClassName } from "../../utils";
import { Badge } from "~/components/ui/badge";
import LinkifiedText from "~/features/forum/components/linkified-text";

type RepliedAnswer = NonNullable<AnswerResponse["repliedAnswers"]>[number];

interface NestedReplyCardProps {
  repliedAnswer: RepliedAnswer;
  questionId?: string;
  isCurrentAuthor?: boolean;
  isAuthenticated?: boolean;
  reportReasons: ReportReasonData[];
  isAnswerByQuestionAuthor?: boolean;
}

export default function NestedReplyCard({
  repliedAnswer,
  questionId,
  isAuthenticated = false,
  isCurrentAuthor,
  reportReasons,
  isAnswerByQuestionAuthor = false,
}: NestedReplyCardProps) {
  const formattedDate = formatMinutesOrHoursAgo(repliedAnswer.createdAt);
  const imageUrl = resolveImageURL(repliedAnswer.author.avatarKey);
  const [isHovered, setIsHovered] = useState(false);
  const location = useLocation();
  const cardRef = useRef<HTMLElement>(null);
  const id = decodeURIComponent(location.hash.replace(/^#answer-/, ""));
  const isHighlighted = id === repliedAnswer.id;
  const [showAnimation, setShowAnimation] = useState(false);

  useEffect(() => {
    if (isHighlighted && cardRef.current) {
      setTimeout(() => {
        cardRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }, 100);
      setShowAnimation(true);
      const timer = setTimeout(() => setShowAnimation(false), 1500);
      return () => clearTimeout(timer);
    }
  }, [isHighlighted]);

  return (
    <motion.article
      ref={cardRef}
      id={`answer-${repliedAnswer.id}`}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 6 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      className={cn(
        "w-full rounded-xl border border-slate-200 bg-[#fffefe] px-5 py-5 shadow-[0px_1px_2px_rgba(15,23,42,0.04)]",
        showAnimation && highlightAnswerClassName,
      )}
    >
      <div className="flex w-full items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3">
            <Avatar>
              {imageUrl && (
                <AvatarImage
                  src={imageUrl}
                  alt={repliedAnswer.author.name ?? "Author avatar"}
                />
              )}
              <AvatarFallback className="bg-[#dfe3e6] text-xs font-semibold text-[#2c2f31]">
                {getInitials(repliedAnswer.author.name ?? "") || "?"}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
              <div className="text-base leading-6 font-semibold text-[#2c2f31]">
                {repliedAnswer.author.name}
              </div>
              <span className="text-xs leading-4 text-[#595c5e]">
                {formattedDate}
              </span>
            </div>
          </div>
          {isAnswerByQuestionAuthor && (
            <Badge
              variant="secondary"
              className="pointer-events-none shrink-0 bg-green-100 text-xs font-semibold text-green-700"
            >
              Author
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isCurrentAuthor ? (
            <SlideToLeftHoverAnimation isHovered={isHovered}>
              <AddAnswerDialog
                questionId={questionId}
                isEditing
                data={{ id: repliedAnswer.id, body: repliedAnswer.body }}
                trigger={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 rounded-xl bg-[#f9fafb] text-[#99a1af] hover:bg-[#f1f5f9] hover:text-[#344256]"
                    aria-label="Edit reply"
                  >
                    <Pencil size={12} />
                  </Button>
                }
              />
              <DeleteAnswerDialog
                answerId={repliedAnswer.id}
                trigger={
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="h-7 w-7 rounded-xl bg-[#f9fafb] text-[#99a1af] hover:bg-[#f1f5f9] hover:text-[#344256]"
                    aria-label="Delete reply"
                  >
                    <Trash2 size={12} />
                  </Button>
                }
              />
            </SlideToLeftHoverAnimation>
          ) : null}
        </div>
      </div>

      <p className="mt-4 text-sm leading-[22.75px] whitespace-pre-line text-[#595c5e]">
        <LinkifiedText text={repliedAnswer.body} />
      </p>

      <div className="mt-4 flex items-center justify-between pt-[1.2px]">
        <AnswerVoteComponent
          answerId={repliedAnswer.id}
          score={repliedAnswer.score}
          viewerVote={repliedAnswer.viewerVote}
          className="w-auto flex-row items-center gap-0 pt-0"
        />

        {!isCurrentAuthor && (
          <ForumReportDialog
            title={repliedAnswer.body}
            id={repliedAnswer.id}
            type={ReportDialogType.ANSWER}
            reportReasons={reportReasons}
            isAuthenticated={isAuthenticated}
          />
        )}
      </div>
    </motion.article>
  );
}
