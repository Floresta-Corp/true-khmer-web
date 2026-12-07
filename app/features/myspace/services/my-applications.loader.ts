import type { Route } from "project-types/myspace/route/+types/my-applications";
import {
  getMyApplicationResponse,
  type MyApplicationQueryParams,
} from "~/api/myspace/my-application.server";
import {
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
  // With Launchpad switched off, list volunteer applications only: project
  // applications would open pages that answer 404.
  const launchpadOn = context.get(featuresContext).launchpad;
  const queryParams = {
    type: !launchpadOn ? "volunteer" : type.success ? type.data : "all",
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
