import type { Route } from "project-types/workspace/manage-volunteer/route/+types/manage-volunteer";
import z from "zod";
import { requireUser } from "~/lib/server/route-guards.server";
import { withAuthData } from "~/lib/server/auth-response.server";
import {
  getManagePostDetail,
  myManagePost,
} from "~/api/manage-volunteer/manage-volunteer.server";
import {
  PostingFilterSchema,
  type ManagePost,
  type ManagePostPagination,
} from "~/features/workspace/manage-volunteer/types";

export type ManagePostLoaderData = {
  postings: ManagePost[];
  pagination: ManagePostPagination | null;
  userId: string | null;
};

export async function manageVolunteerLoader({ request }: Route.LoaderArgs) {
  const auth = await requireUser(request);
  const userId = auth.user.id;

  if (!userId) {
    return withAuthData(auth, {
      postings: [],
      pagination: null,
      userId: null,
    } satisfies ManagePostLoaderData);
  }

  const url = new URL(request.url);

  const filterParam = url.searchParams.get("filter");
  const filterResult = filterParam
    ? PostingFilterSchema.safeParse(filterParam)
    : null;
  const filter =
    filterResult?.success && filterResult.data !== "all"
      ? filterResult.data
      : undefined;

  const pageParam = url.searchParams.get("page");
  const page = pageParam
    ? z.coerce.number().int().positive().safeParse(pageParam).data
    : undefined;

  const filterSuspendedLocally = filter === "suspended";
  const search = url.searchParams.get("search") ?? undefined;
  const result = await myManagePost(request, {
    search,
    filter: filterSuspendedLocally ? undefined : filter,
    page: filterSuspendedLocally ? 1 : page,
  });

  let postings = result?.data?.postings ?? [];
  let pagination = result?.data?.pagination ?? null;

  if (filterSuspendedLocally && pagination) {
    const remainingPages = await Promise.all(
      Array.from({ length: Math.max(0, pagination.totalPages - 1) }, (_, i) =>
        myManagePost(request, {
          search,
          page: i + 2,
          limit: pagination?.limit,
        }),
      ),
    );
    const allPostings = [
      ...postings,
      ...remainingPages.flatMap(
        (pageResult) => pageResult?.data?.postings ?? [],
      ),
    ];
    const matchingPostings = allPostings.filter(
      (posting) => posting.status === "SUSPENDED",
    );
    const limit = pagination.limit;
    const requestedPage = page ?? 1;
    const totalPages = Math.ceil(matchingPostings.length / limit);

    postings = matchingPostings.slice(
      (requestedPage - 1) * limit,
      requestedPage * limit,
    );
    pagination = {
      ...pagination,
      page: requestedPage,
      total: matchingPostings.length,
      totalPages,
      hasPreviousPage: requestedPage > 1,
      hasNextPage: requestedPage < totalPages,
    };
  }

  const detailResults = await Promise.allSettled(
    postings.map((posting) => getManagePostDetail(request, {}, posting.id)),
  );
  const recruitedCounts = new Map(
    postings.flatMap((posting, index) => {
      const detail = detailResults[index];
      if (detail?.status !== "fulfilled") return [];

      const statuses = detail.value?.data?.detail?.stats?.statuses;
      if (!statuses) return [];

      return [[posting.id, statuses.CONFIRMED + statuses.COMPLETED] as const];
    }),
  );

  return withAuthData(auth, {
    postings: postings.map((posting) => ({
      ...posting,
      confirmedCount: recruitedCounts.get(posting.id) ?? posting.confirmedCount,
    })),
    pagination,
    userId,
  } satisfies ManagePostLoaderData);
}
