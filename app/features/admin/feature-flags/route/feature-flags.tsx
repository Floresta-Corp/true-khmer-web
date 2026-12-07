import { isRouteErrorResponse, useRouteError } from "react-router";

import { AccessRestricted } from "~/features/admin/components/access-restricted";
import FeatureFlagsPage from "../components/pages/feature-flags-page";
import { featureFlagsAction } from "../services/feature-flags.action";
import { featureFlagsLoader } from "../services/feature-flags.loader";

export const loader = featureFlagsLoader;
export const action = featureFlagsAction;

export function meta() {
  return [{ title: "Feature Switches | True Khmer" }];
}

export function ErrorBoundary() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 403) {
    return <AccessRestricted message={error.data?.message} />;
  }
  throw error;
}

export default function FeatureFlags() {
  return <FeatureFlagsPage />;
}
