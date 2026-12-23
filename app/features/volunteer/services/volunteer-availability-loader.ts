import type { LoaderFunctionArgs } from "react-router";
import { getOpportunityAvailability } from "~/api/volunteer/volunteer.opportunities.server";
import { ProtectedApiError } from "~/lib/server/api-client.server";

export async function VolunteerAvailabilityLoader({
  request,
  params,
}: LoaderFunctionArgs) {
  const readAt = Date.now();
  try {
    const remaining = await getOpportunityAvailability(request, params.id!);
    return Response.json(
      { ok: true, remaining, readAt },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return Response.json(
      { ok: false, error: "Could not load role availability" },
      { status: error instanceof ProtectedApiError ? error.status : 502 },
    );
  }
}
