import type { Route } from "project-types/myspace/route/+types/my-applications";
import { data } from "react-router";
import {
  getMyApplicationResponse,
  type MyApplicationQueryParams,
} from "~/api/myspace/my-application.server";
import {
  effectiveApplicationType,
  MyApplicationFilterSchema,
  MyApplicationListTypeSchema,
  type GetMyApplicationResponse,
} from "~/features/myspace/types";
import { featuresContext } from "~/lib/server/features.server";

interface MyApplicationLoaderResponse {
  myApplication: GetMyApplicationResponse;
}

export async function myApplicationsLoader({
  request,
  context,
}: Route.LoaderArgs) {
  const url = new URL(request.url);
  const typeParam = url.searchParams.get("tab") || "all";
  const filterParam = url.searchParams.get("filter") || "all";
  const type = MyApplicationListTypeSchema.safeParse(typeParam);
  const filter = MyApplicationFilterSchema.safeParse(filterParam);
  // Leave out the rows of a switched-off area: they would open pages that
  // answer 404. With both areas off there is nothing to list.
  const effectiveType = effectiveApplicationType(
    type.success ? type.data : "all",
    context.get(featuresContext),
  );
  if (!effectiveType) {
    throw data(null, { status: 404, statusText: "Not Found" });
  }
  const queryParams = {
    type: effectiveType,
    filter: filter.success ? filter.data : "all",
  } satisfies MyApplicationQueryParams;

  const myApplicationResult = await getMyApplicationResponse(
    request,
    queryParams,
  );
  return {
    myApplication: myApplicationResult.data,
  } satisfies MyApplicationLoaderResponse;
}
