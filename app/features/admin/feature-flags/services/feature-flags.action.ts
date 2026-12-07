import { data } from "react-router";
import type { Route } from "project-types/admin/feature-flags/route/+types/feature-flags";

import { updateAdminFeatureFlag } from "~/api/admin/feature-flags/feature-flags.server";
import { FEATURE_KEYS, type FeatureKey } from "~/lib/features";
import { ProtectedApiError } from "~/lib/server/api-client.server";
import { invalidateFeaturesCache } from "~/lib/server/features.server";
import { requireSuperAdmin } from "~/lib/server/route-guards.server";
import { RESTRICTED_MESSAGE } from "./feature-flags.loader";

function isFeatureKey(value: string): value is FeatureKey {
  return (FEATURE_KEYS as readonly string[]).includes(value);
}

export type FeatureFlagsActionData =
  | { ok: true; key: FeatureKey; enabled: boolean }
  | { ok: false; error: string };

export async function featureFlagsAction({ request }: Route.ActionArgs) {
  const { accessToken, setCookie } = await requireSuperAdmin(
    request,
    RESTRICTED_MESSAGE,
  );
  const init = setCookie ? { headers: { "Set-Cookie": setCookie } } : {};

  const formData = await request.formData();
  const key = String(formData.get("key") ?? "");
  const enabled = formData.get("enabled") === "true";

  if (!isFeatureKey(key)) {
    return data<FeatureFlagsActionData>(
      { ok: false, error: "Unknown feature." },
      { ...init, status: 400 },
    );
  }

  try {
    await updateAdminFeatureFlag(request, accessToken, key, enabled);
    // This server shows the change at once; others within their cache window.
    invalidateFeaturesCache();
    return data<FeatureFlagsActionData>({ ok: true, key, enabled }, init);
  } catch (error) {
    const message =
      error instanceof ProtectedApiError
        ? error.message
        : "Couldn't change the switch. Please try again.";
    return data<FeatureFlagsActionData>(
      { ok: false, error: message },
      { ...init, status: 500 },
    );
  }
}
