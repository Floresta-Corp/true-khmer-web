import { requireUser } from "~/lib/server/route-guards.server";
import {
  ProtectedApiError,
  type ApiResult,
} from "~/lib/server/api-client.server";
import { withAuthData } from "~/lib/server/auth-response.server";
import {
  parseVoteAction,
  submitVoteAction,
  parseAnswerVoteAction,
  submitAnswerVoteAction,
  reportQuestionAction,
  reportAnswerAction,
} from "./forum.vote-helpers";
import {
  updateAnswerById,
  deleteAnswerById,
  createAnswerByQuestionId,
  addSaveQuestion,
  deleteSaveQuestion,
  markAsBestAnswer,
  unmarkBestAnswer,
} from "~/api/forum/forum.server";
import type { Route as ForumDetailRoute } from "project-types/forum/route/+types/forum.$id";
import { transformActionResponse } from "~/lib/server/action-response.server";

export async function forumDetailAction({
  request,
  params,
}: ForumDetailRoute.ActionArgs) {
  const auth = await requireUser(request);
  const respond = <T>(payload: T, init?: ResponseInit) =>
    withAuthData(auth, payload, init);
  // A refreshed session travels as a Set-Cookie header, never in the body:
  // action data reaches the client, and the cookie holds the tokens.
  const respondWithApiResult = <T>(result: ApiResult<T>) =>
    withAuthData(
      {
        setCookie: [auth.setCookie, result.setCookie].flatMap((cookie) =>
          cookie ? cookie : [],
        ),
      },
      result.data,
    );

  const formData = await request.formData();
  const method = request.method.toUpperCase();
  const questionId = params.questionId;
  const answerId = String(formData.get("answerId") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const _replyToAnswer = String(formData.get("replyToAnswer") ?? "").trim();
  const replyToAnswer = _replyToAnswer === "" ? null : _replyToAnswer;
  const actionType = String(formData.get("actionType") ?? "").trim();

  const allowedActionTypes = new Set([
    "vote-question",
    "vote-answer",
    "delete-answer",
    "update-answer",
    "create-answer",
    "report-answer",
    "report-question",
    "save-question",
    "unsave-question",
    "mark-as-best-answer",
    "unmark-best-answer",
  ]);

  if (actionType && !allowedActionTypes.has(actionType)) {
    return respond({
      ok: false,
      message: "Unsupported action.",
    });
  }

  if (actionType === "mark-as-best-answer") {
    const answerId = String(formData.get("answerId") ?? "").trim();
    if (!answerId) {
      return respond({
        ok: false,
        message: "Answer ID is required for marking as best answer.",
      });
    }
    try {
      return respondWithApiResult(await markAsBestAnswer(request, answerId));
    } catch (error) {
      // Auth redirects (thrown Response) must propagate so the user reaches login.
      if (error instanceof Response) throw error;
      return respond(transformActionResponse(error));
    }
  }

  if (actionType === "unmark-best-answer") {
    if (!answerId) {
      return respond({
        ok: false,
        message: "Answer ID is required for unmarking the best answer.",
      });
    }
    try {
      return respondWithApiResult(await unmarkBestAnswer(request, answerId));
    } catch (error) {
      if (error instanceof Response) throw error;
      return respond(transformActionResponse(error));
    }
  }

  if (actionType === "report-question") {
    return respond(await reportQuestionAction(request, formData));
  }

  if (actionType === "report-answer") {
    return respond(await reportAnswerAction(request, formData, questionId));
  }

  if (actionType === "vote-question") {
    const parsedVoteAction = parseVoteAction(formData);
    if (!parsedVoteAction.ok) {
      return respond({
        ok: false,
        message: parsedVoteAction.message,
      });
    }

    return respond(await submitVoteAction(request, parsedVoteAction));
  }

  if (actionType === "save-question") {
    const saveQuestionId = String(formData.get("questionId") ?? "").trim();
    if (!saveQuestionId) {
      return respond({
        ok: false,
        message: "Question ID is required for saving.",
      });
    }
    try {
      return respond(await addSaveQuestion(request, saveQuestionId));
    } catch (error) {
      if (error instanceof ProtectedApiError) {
        return respond({
          ok: false,
          message: error.message || "Failed to save question.",
        });
      }
      return respond({
        ok: false,
        message: "Failed to save question.",
      });
    }
  }

  if (actionType === "unsave-question") {
    const saveQuestionId = String(formData.get("questionId") ?? "").trim();
    if (!saveQuestionId) {
      return respond({
        ok: false,
        message: "Question ID is required for unsaving.",
      });
    }
    try {
      return respond(await deleteSaveQuestion(request, saveQuestionId));
    } catch (error) {
      if (error instanceof ProtectedApiError) {
        return respond({
          ok: false,
          message: error.message || "Failed to unsave question.",
        });
      }
      return respond({
        ok: false,
        message: "Failed to unsave question.",
      });
    }
  }

  if (actionType === "update-answer") {
    if (method !== "PATCH") {
      return respond({
        ok: false,
        message: "Invalid method for updating an answer.",
      });
    }

    if (!answerId) {
      return respond({
        ok: false,
        message: "Answer ID is required.",
      });
    }

    if (!body) {
      return respond({
        ok: false,
        message: "Answer body is required.",
      });
    }

    return respond(await updateAnswerById(request, answerId, { body }));
  }

  if (actionType === "vote-answer") {
    const parsedAnswerVoteAction = parseAnswerVoteAction(formData);
    if (!parsedAnswerVoteAction.ok) {
      return respond({
        ok: false,
        message: parsedAnswerVoteAction.message,
      });
    }

    return respond(
      await submitAnswerVoteAction(request, parsedAnswerVoteAction),
    );
  }

  if (actionType === "delete-answer") {
    if (!answerId) {
      return respond({
        ok: false,
        message: "Answer ID is required.",
      });
    }

    return respond(await deleteAnswerById(request, answerId));
  }

  if (!questionId) {
    return respond({
      ok: false,
      message: "Question ID is required.",
    });
  }

  if (actionType === "create-answer" || !actionType) {
    if (!body) {
      return respond({
        ok: false,
        message: "Answer body is required.",
      });
    }

    const input = {
      questionId,
      body,
      replyToAnswer: replyToAnswer ?? undefined,
    };

    return respond(await createAnswerByQuestionId(request, input));
  }

  return respond({
    ok: false,
    message: "Unsupported action.",
  });
}
