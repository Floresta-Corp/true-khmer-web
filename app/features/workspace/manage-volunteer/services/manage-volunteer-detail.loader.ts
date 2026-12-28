import type { Route } from "project-types/workspace/manage-volunteer/route/+types/manage-volunteer.$id";
import z from "zod";
import { requireUser } from "~/lib/server/route-guards.server";
import { withAuthData } from "~/lib/server/auth-response.server";
import {
  getCandidateNote,
  getManagePostDetail,
  getPostingSuspension,
  type PostingSuspension,
} from "~/api/manage-volunteer/manage-volunteer.server";
import {
  PostingApplicantFilter,
  type DetailCandidateResponse,
  type PostDetailPagination,
  type PostingDetail,
} from "~/features/workspace/manage-volunteer/types";

export type ManagePostDetailLoaderData = {
  postDetail: PostingDetail | null;
  pagination: PostDetailPagination | null;
  userId: string | null;
  candidateNote: DetailCandidateResponse | null;
  suspension: PostingSuspension | null;
};

export async function manageVolunteerDetailLoader({
  request,
  params,
}: Route.LoaderArgs) {
  const auth = await requireUser(request);
  const userId = auth.user.id;

  if (!userId) {
    return withAuthData(auth, {
      postDetail: null,
      pagination: null,
      userId: null,
      candidateNote: null,
      suspension: null,
    } satisfies ManagePostDetailLoaderData);
  }

  const url = new URL(request.url);

  const filterType = url.searchParams.get("filter");
  const filter = PostingApplicantFilter.safeParse(filterType).data ?? "all";

  const pageParam = url.searchParams.get("page");
  const page = pageParam
    ? z.coerce.number().int().positive().safeParse(pageParam).data
    : undefined;

  const candidateId = url.searchParams.get("candidateId");

  const filterCompletedLocally = filter === "completed";
  const search = url.searchParams.get("search")?.trim() ?? "";
  const searchLower = search.toLowerCase();
  const filterApplicantsLocally = filterCompletedLocally || search.length > 0;
  const [result, candidateNoteResult] = await Promise.all([
    getManagePostDetail(
      request,
      {
        // The API search currently only covers applicant names. Fetch the
        // filtered status set and match both names and emails below.
        search: undefined,
        filter: filterCompletedLocally ? "all" : filter,
        page: filterApplicantsLocally ? 1 : page,
      },
      params.id,
    ),
    candidateId
      ? getCandidateNote(request, params.id, candidateId)
      : Promise.resolve(null),
  ]);

  let postDetail = result?.data?.detail ?? null;

  if (filterApplicantsLocally && postDetail) {
    const firstPage = postDetail;
    const remainingPages = await Promise.all(
      Array.from(
        { length: Math.max(0, firstPage.pagination.totalPages - 1) },
        (_, i) =>
          getManagePostDetail(
            request,
            {
              search: undefined,
              filter: filterCompletedLocally ? "all" : filter,
              page: i + 2,
              limit: firstPage.pagination.limit,
            },
            params.id,
          ),
      ),
    );
    const matchingApplicants = [
      ...firstPage.applicants,
      ...remainingPages.flatMap(
        (pageResult) => pageResult?.data?.detail?.applicants ?? [],
      ),
    ].filter((applicant) => {
      const matchesStatus =
        !filterCompletedLocally || applicant.overallStatus === "COMPLETED";
      const queryMatches =
        !searchLower ||
        applicant.candidate.name.toLowerCase().includes(searchLower) ||
        applicant.candidate.email.toLowerCase().includes(searchLower);

      return matchesStatus && queryMatches;
    });
    const limit = firstPage.pagination.limit;
    const requestedPage = page ?? 1;
    const totalPages = Math.ceil(matchingApplicants.length / limit);
    const pagination: PostDetailPagination = {
      ...firstPage.pagination,
      page: requestedPage,
      total: matchingApplicants.length,
      totalPages,
      hasPreviousPage: requestedPage > 1,
      hasNextPage: requestedPage < totalPages,
    };

    postDetail = {
      ...firstPage,
      applicants: matchingApplicants.slice(
        (requestedPage - 1) * limit,
        requestedPage * limit,
      ),
      pagination,
    };
  }

  const suspension =
    postDetail?.posting?.status === "SUSPENDED"
      ? await getPostingSuspension(request, params.id)
      : null;

  return withAuthData(auth, {
    postDetail,
    pagination: postDetail?.pagination ?? null,
    userId,
    candidateNote: candidateNoteResult?.data ?? null,
    suspension,
  } satisfies ManagePostDetailLoaderData);
}
