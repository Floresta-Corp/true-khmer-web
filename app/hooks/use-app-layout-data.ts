import { useRouteLoaderData } from "react-router";
import type { loader as appLayoutLoader } from "~/layout/app-layout";

/**
 * The app layout's loader data (the signed-in user). The /km copy of the
 * layout has its own route id ("layout/app-layout.km"), and only one of the
 * two is matched on a page, so both are read.
 */
export function useAppLayoutData() {
  const english =
    useRouteLoaderData<typeof appLayoutLoader>("layout/app-layout");
  const khmer = useRouteLoaderData<typeof appLayoutLoader>(
    "layout/app-layout.km",
  );
  return english ?? khmer;
}
