import { data } from "react-router";
import type { Route } from "project-types/admin/feature-flags/route/+types/feature-flags";

import { getAdminFeatureFlags } from "~/api/admin/feature-flags/feature-flags.server";
import { requireSuperAdmin } from "~/lib/server/route-guards.server";

export const RESTRICTED_MESSAGE =
  "Feature switches are restricted to Super Admins.";

export async function featureFlagsLoader({ request }: Route.LoaderArgs) {
  const { accessToken, setCookie } = await requireSuperAdmin(
    request,
    RESTRICTED_MESSAGE,
  );

  const result = await getAdminFeatureFlags(request, accessToken);

  return data(
    { flags: result.flags },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}
