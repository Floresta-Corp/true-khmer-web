import {
  Reply,
  Clock,
  ThumbsUp,
  Edit2,
  Trash2,
  ThumbsDown,
  Meh,
} from "lucide-react";
import ThreadsTitle from "./threads-title";
import { Card, CardContent } from "~/components/ui/card";
import { useLoaderData } from "react-router";
import { Link } from "~/lib/i18n/navigation";
import type { loader } from "../../route/forum.new";
import { Button } from "~/components/ui/button";
import { formatMinutesOrHoursAgo } from "~/lib/time";
import type { AnswerResponse } from "~/types/api-client";
import DeleteAnswerDialog from "../dialog/delete-answer-dialog";
import AddAnswerDialog from "../dialog/add-answer-dialog";
import AnswerCardSkeleton from "../card/answer-card-skeleton";

interface MyActivityAnswerListProps {
  isLoading?: boolean;
}

function AnswerScoreIcon({ score }: { score: number }) {
  if (score === 0) {
    return <Meh size={11} className="text-gray-500" />;
  } else if (score > 0) {
    return <ThumbsUp size={11} className="text-green-500" />;
  } else if (score < 0) {
    return <ThumbsDown size={11} className="text-red-500" />;
  }
}

function CheckHelpFul(score: number) {
  if (score === 0) return `Ok`;
  if (score > 0) return `Helpful`;
  if (score < 0) return `Not helpful`;
}

export default function MyActivityAnswerList({
  isLoading,
}: MyActivityAnswerListProps) {
  const { answers } = useLoaderData<typeof loader>();

  if (isLoading && (!answers || answers.length === 0)) {
    return (
      <div className="pb-3.75">
        <ThreadsTitle
          icon={<Reply className="size-2.5" />}
          title="My answers"
        />
        <div className="flex flex-col gap-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <AnswerCardSkeleton key={`answer-card-skeleton-${index}`} />
          ))}
        </div>
      </div>
    );
  }

  if (!answers || answers.length === 0) {
    return (
      <div className="pb-3.75">
        <ThreadsTitle
          icon={<Reply className="size-2.5" />}
          title="My answers"
        />
        <div className="py-12 text-center text-[#9eacc0]">No answers found</div>
      </div>
    );
  }

  return (
    <div className="pb-3.75">
      <ThreadsTitle icon={<Reply className="size-2.5" />} title="My answers" />
      <div className="flex flex-col gap-4">
        {answers.map((answer: AnswerResponse) => (
          <Card
            key={answer.id}
            className="w-full max-w-134 rounded-3xl border-[#f3f4f6] p-4 shadow-none sm:p-6"
          >
            <CardContent className="space-y-4 p-0">
              {/* Header with Answer label and timestamp */}
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="text-xs font-bold text-[#2f6fe4]">Answer</p>
                <div className="flex items-center gap-1.5 text-[#9eacc0] sm:ml-auto">
                  <Clock size={16} className="shrink-0" />
                  <span className="text-xs font-medium">
                    {formatMinutesOrHoursAgo(answer.createdAt)}
                  </span>
                </div>
              </div>

              {/* Answer body */}
              <p className="line-clamp-3 text-xs leading-relaxed text-[#65758b]">
                {answer.body}
              </p>

              {/* Footer with helpful count and action buttons */}
              <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 flex-wrap items-center gap-2.5 sm:gap-6">
                  {/* Helpful count */}
                  {(answer.score || answer.score !== 0) && (
                    <div className="flex items-center gap-1.5 text-[#9eacc0]">
                      <AnswerScoreIcon score={answer.score} />
                      <div className="flex gap-1.5 text-xs font-semibold">
                        <p>{answer.score}</p>
                        <p>{CheckHelpFul(answer.score)}</p>
                      </div>
                    </div>
                  )}
                  {/* View discussion thread link */}
                  <Link
                    to={`/forum/${answer.questionId}`}
                    className="text-xs font-semibold wrap-break-word text-[#2f6fe4] hover:underline"
                  >
                    View discussion thread
                  </Link>
                </div>

                {/* Edit and Delete buttons */}
                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <AddAnswerDialog
                    questionId={answer.questionId}
                    isAuthenticated
                    isEditing
                    data={answer}
                    trigger={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-[26.25px] w-[26.25px] rounded-xl bg-[#f9fafb] text-[#99a1af] hover:bg-[#f1f5f9] hover:text-[#344256]"
                      >
                        <Edit2 size={12.25} />
                      </Button>
                    }
                  />
                  <DeleteAnswerDialog
                    answerId={answer.id}
                    trigger={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-[26.25px] w-[26.25px] rounded-xl bg-[#f9fafb] text-[#99a1af] hover:bg-[#f1f5f9] hover:text-[#344256]"
                      >
                        <Trash2 size={12.25} />
                      </Button>
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
