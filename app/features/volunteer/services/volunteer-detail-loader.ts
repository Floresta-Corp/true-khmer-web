import type { Route as VolunteerRoute } from "project-types/volunteer/route/+types/volunteer.$id";
import { getUserId } from "~/lib/server/session.server";
import {
  getOpportunityById,
  getPublicOpportunityById,
} from "~/api/volunteer/volunteer.opportunities.server";
import type { GetReportingTypesResponse } from "~/types/api-client";
import { getReportReasons } from "~/api/reporting";
import { GetProfileById } from "~/api/profile/profile.server";

export async function VolunteerDetailLoader({
  request,
  params,
}: VolunteerRoute.LoaderArgs) {
  const userId = await getUserId(request);
  // Taken before the read, so a slow response is not mistaken for a fresh one.
  const rolesReadAt = Date.now();
  const [volunteerResult, reportReasons] = await Promise.all([
    userId
      ? getOpportunityById(request, params.id)
      : getPublicOpportunityById(request, params.id),
    getReportReasons(request),
  ]);

  const volunteer = volunteerResult?.data.opportunity;
  let organizerVolunteerCount: number | undefined;

  if (volunteer?.organizer?.id) {
    try {
      const profileResult = await GetProfileById(
        request,
        volunteer.organizer.id,
      );
      organizerVolunteerCount =
        profileResult.data?.profile.postedCounts?.volunteer;
    } catch (error) {
      console.warn(
        `[volunteer] organizer profile count unavailable for ${volunteer.organizer.id}`,
        error,
      );
      organizerVolunteerCount = undefined;
    }
  }

  return {
    volunteer,
    rolesReadAt,
    userId,
    reportReasons,
    organizerVolunteerCount,
  };
}
