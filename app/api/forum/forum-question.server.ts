import { saveItem, unsaveItem } from "~/api/saved-items/saved-items.server";
import {
  apiRequestWithOptionalSession,
  apiRequestWithSession,
} from "~/lib/server/api-client.server";
import { ProtectedApiError } from "~/lib/server/api-client.server";
import type {
  GetQuestionsResponse,
  GetQuestionResponse,
  PresignForumQuestionImageUploadResponse,
  GetMyQuestionsResponse,
} from "~/types/api-client";
import type {
  CreateForumQuestionInput,
  QuestionSortBy,
  ForumQuestionImagePresignInput,
} from "~/features/forum/types";
import { ForumQuestionImagePresignInputSchema } from "~/features/forum/types";
import type { VoteIntent } from "~/services/types";

/** A question a moderator removed; `reason` is only sent to its author. */
export type QuestionRemoval = { reason: string | null };

// The API answers a moderator-removed question with a 404 that says so; an
// author's own delete stays a plain 404.
function moderatorRemovalFrom(
  error: ProtectedApiError,
): QuestionRemoval | null {
  // `error.code` is the payload's own `code` (see accessErrorCodeFromPayload).
  if (error.code !== "REMOVED_BY_MODERATOR") return null;
  const details = error.details;
  const reason =
    details && typeof details === "object" && !Array.isArray(details)
      ? details.reason
      : null;
  return { reason: typeof reason === "string" ? reason : null };
}

export interface QuestionPaginationParams {
  cursor?: string;
  limit?: number;
  categoryId?: string;
  tagId?: string;
  sortBy?: QuestionSortBy;
  isUnanswered?: boolean;
  isTrending?: boolean;
  search?: string;
}

export async function createForumQuestion(
  request: Request,
  payload: CreateForumQuestionInput,
) {
  const result = await apiRequestWithSession<
    GetQuestionResponse,
    CreateForumQuestionInput
  >(request, "/forum/questions", {
    method: "POST",
    body: payload,
  });

  return result;
}

export async function myForumQuestion(request: Request) {
  const result = await apiRequestWithSession<GetMyQuestionsResponse>(
    request,
    `/forum/questions/my-questions`,
    {
      method: "GET",
    },
  );
  return result;
}

export async function updateForumQuestion(
  request: Request,
  questionId: string,
  payload: CreateForumQuestionInput,
) {
  const result = await apiRequestWithSession<
    GetQuestionResponse,
    CreateForumQuestionInput
  >(request, `/forum/questions/edit-question/${questionId}`, {
    method: "PATCH",
    body: payload,
  });

  return result;
}

export async function deleteForumQuestion(
  request: Request,
  questionId: string,
) {
  const result = await apiRequestWithSession<GetQuestionResponse>(
    request,
    `/forum/questions/delete-question/${questionId}`,
    {
      method: "DELETE",
    },
  );

  return result;
}

export async function voteForumQuestion(
  request: Request,
  questionId: string,
  voteType: VoteIntent,
) {
  const result = await apiRequestWithSession<
    GetQuestionResponse,
    { voteType: VoteIntent }
  >(request, `/forum/questions/vote-question/${questionId}`, {
    method: "POST",
    body: { voteType },
  });

  return result;
}

export async function getPublicQuestionPagination(
  request: Request,
  params: QuestionPaginationParams,
) {
  const queryParams = new URLSearchParams();
  if (params.cursor) queryParams.set("cursor", params.cursor);
  if (params.limit) queryParams.set("limit", params.limit.toString());
  if (params.categoryId) queryParams.set("categoryId", params.categoryId);
  if (params.tagId) queryParams.set("tagId", params.tagId);
  if (params.sortBy) queryParams.set("sortBy", params.sortBy);
  if (params.isTrending) queryParams.set("isTrending", "true");
  if (params.isUnanswered) queryParams.set("isUnanswered", "true");
  if (params.search) queryParams.set("search", params.search);

  const result = await apiRequestWithOptionalSession<GetQuestionsResponse>(
    request,
    `/forum/public/questions?${queryParams.toString()}`,
    {
      method: "GET",
    },
  );

  return result;
}

export async function getQuestionPagination(
  request: Request,
  params: QuestionPaginationParams,
) {
  const queryParams = new URLSearchParams();
  if (params.cursor) queryParams.set("cursor", params.cursor);
  if (params.limit) queryParams.set("limit", params.limit.toString());
  if (params.categoryId) queryParams.set("categoryId", params.categoryId);
  if (params.tagId) queryParams.set("tagId", params.tagId);
  if (params.sortBy) queryParams.set("sortBy", params.sortBy);
  if (params.isTrending) queryParams.set("isTrending", "true");
  if (params.isUnanswered) queryParams.set("isUnanswered", "true");
  if (params.search) queryParams.set("search", params.search);

  const result = await apiRequestWithSession<GetQuestionsResponse>(
    request,
    `/forum/questions?${queryParams.toString()}`,
    {
      method: "GET",
    },
  );

  return result;
}

export async function getPublicQuestionById(
  request: Request,
  questionId: string,
) {
  try {
    const result = await apiRequestWithOptionalSession<GetQuestionResponse>(
      request,
      `/forum/public/questions/${questionId}`,
      {
        method: "GET",
      },
    );

    return result;
  } catch (error) {
    if (error instanceof ProtectedApiError && error.status === 404) {
      return { data: null, removal: moderatorRemovalFrom(error) };
    }

    throw error;
  }
}

export async function getQuestionById(request: Request, questionId: string) {
  try {
    const result = await apiRequestWithSession<GetQuestionResponse>(
      request,
      `/forum/questions/${questionId}`,
      {
        method: "GET",
      },
    );

    return result;
  } catch (error) {
    if (error instanceof ProtectedApiError && error.status === 404) {
      return { data: null, removal: moderatorRemovalFrom(error) };
    }

    throw error;
  }
}

// Saves go through the unified /saved-items endpoints rather than the
// per-domain ones, so everything the web saves lands in saved_item and shows
// up on the saved-items page.
export async function deleteSaveQuestion(request: Request, questionId: string) {
  return await unsaveItem(request, "forum", questionId);
}

export async function addSaveQuestion(request: Request, questionId: string) {
  return await saveItem(request, "forum", questionId);
}

export async function presignForumQuestionImage(
  request: Request,
  input: ForumQuestionImagePresignInput,
) {
  const body = ForumQuestionImagePresignInputSchema.parse(input);

  const result = await apiRequestWithSession<
    PresignForumQuestionImageUploadResponse,
    ForumQuestionImagePresignInput
  >(request, "/forum/questions/image/presign", {
    method: "POST",
    body,
  });

  return result;
}
