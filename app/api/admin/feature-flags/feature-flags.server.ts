import { apiRequestWithAccessToken } from "~/lib/server/api-client.server";
import type { FeatureKey } from "~/lib/features";

export type AdminFeatureFlag = {
  key: FeatureKey;
  enabled: boolean;
  updatedAt: string | null;
  updatedBy: { id: string; name: string } | null;
};

type AdminFeatureFlagsResponse = {
  ok: true;
  flags: AdminFeatureFlag[];
};

const BASE_PATH = "/admin/feature-flags";

// GET /v1/admin/feature-flags — every area with its switch (super admin).
export function getAdminFeatureFlags(request: Request, accessToken: string) {
  return apiRequestWithAccessToken<AdminFeatureFlagsResponse>(
    request,
    accessToken,
    BASE_PATH,
    { method: "GET", cache: "no-store" },
  );
}

// PATCH /v1/admin/feature-flags/:key — switch an area on or off.
export function updateAdminFeatureFlag(
  request: Request,
  accessToken: string,
  key: FeatureKey,
  enabled: boolean,
) {
  return apiRequestWithAccessToken<
    AdminFeatureFlagsResponse,
    { enabled: boolean }
  >(request, accessToken, `${BASE_PATH}/${encodeURIComponent(key)}`, {
    method: "PATCH",
    body: { enabled },
  });
}
