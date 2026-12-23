import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Role } from "~/features/volunteer/types/opportunities";

const REFRESH_INTERVAL_MS = 45_000;

type Availability = {
  opportunityId: string;
  /** Server time at which this read started. */
  readAt: number;
  remaining: Record<string, number>;
};

/** Applies refreshed counts unless the loader's own read is the newer one. */
export function applyAvailability(
  roles: Role[],
  rolesReadAt: number,
  opportunityId: string | undefined,
  latest: Availability | null,
) {
  if (latest?.opportunityId !== opportunityId) return roles;
  if (!latest || latest.readAt < rolesReadAt) return roles;
  return roles.map((role) => ({
    ...role,
    remaining: latest.remaining[role.id] ?? role.remaining,
  }));
}

export function useRoleAvailability(
  opportunityId: string | undefined,
  loaderRoles: Role[] | undefined,
  rolesReadAt: number,
) {
  const [latest, setLatest] = useState<Availability | null>(null);
  const requestRef = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    if (!opportunityId) return;
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;

    try {
      const response = await fetch(
        `/api/volunteer/${encodeURIComponent(opportunityId)}/availability`,
        { signal: controller.signal },
      );
      if (!response.ok) return;
      const { remaining, readAt } = (await response.json()) as Omit<
        Availability,
        "opportunityId"
      >;
      if (controller.signal.aborted) return;
      setLatest({ opportunityId, readAt, remaining });
    } catch {
      // Offline, aborted or an unreadable response: keep the last known counts.
    }
  }, [opportunityId]);

  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    window.addEventListener("focus", refreshIfVisible);
    document.addEventListener("visibilitychange", refreshIfVisible);
    const timer = window.setInterval(refreshIfVisible, REFRESH_INTERVAL_MS);
    return () => {
      window.removeEventListener("focus", refreshIfVisible);
      document.removeEventListener("visibilitychange", refreshIfVisible);
      window.clearInterval(timer);
      requestRef.current?.abort();
    };
  }, [refresh]);

  const roles = useMemo(
    () =>
      applyAvailability(loaderRoles ?? [], rolesReadAt, opportunityId, latest),
    [loaderRoles, rolesReadAt, opportunityId, latest],
  );

  return { roles, refresh };
}
