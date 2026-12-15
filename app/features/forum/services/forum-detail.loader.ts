import { getUserId } from "~/lib/server/session.server";
import {
  getQuestionById,
  getAnswersByQuestionId,
  getPublicQuestionById,
  getPublicAnswersByQuestionId,
} from "~/api/forum/forum.server";
import type { QuestionRemoval } from "~/api/forum/forum-question.server";
import { getReportReasons } from "~/api/reporting";
import type {
  AnswerResponse,
  QuestionResponse,
  GetReportingTypesResponse,
} from "~/types/api-client";
import type { Route as ForumDetailRoute } from "project-types/forum/route/+types/forum.$id";

type ForumDetailLoaderData = {
  question: QuestionResponse | null;
  /** Set when the question is gone because a moderator removed it. */
  removal: QuestionRemoval | null;
  bestAnswer: AnswerResponse[];
  answers: AnswerResponse[];
  userId: string | null;
  reportReasons: GetReportingTypesResponse | null;
};

export async function forumDetailLoader({
  request,
  params,
}: ForumDetailRoute.LoaderArgs) {
  const questionId = params.questionId;
  if (!questionId) {
    throw new Error("No question ID provided");
  }

  const userId = await getUserId(request);

  const url = new URL(request.url);
  const sortBy = url.searchParams.get("sortBy") ?? undefined;

  const [questionResult, answersResult, reportReasons] = await Promise.all(
    userId
      ? ([
          getQuestionById(request, questionId),
          getAnswersByQuestionId(request, questionId, sortBy),
          getReportReasons(request),
        ] as const)
      : ([
          getPublicQuestionById(request, questionId),
          getPublicAnswersByQuestionId(request, questionId, sortBy),
          getReportReasons(request),
        ] as const),
  );

  return {
    question: questionResult.data?.question ?? null,
    removal: "removal" in questionResult ? questionResult.removal : null,
    bestAnswer: answersResult?.data.answers.bestAnswer ?? [],
    answers: answersResult?.data.answers.answers ?? [],
    userId: userId ?? null,
    reportReasons,
  } satisfies ForumDetailLoaderData;
}
