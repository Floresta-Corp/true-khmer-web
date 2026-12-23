import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Role } from "~/features/volunteer/types/opportunities";

const REFRESH_INTERVAL_MS = 45_000;

type Availability = {
  /** The loader roles this refresh was based on. */
  source: Role[];
  remaining: Record<string, number>;
};

/**
 * Keeps each role's `remaining` count fresh while the page is visible.
 *
 * Uses a plain fetch because a failed `useFetcher` load or revalidation renders
 * the route's error boundary, which would discard an application in progress.
 * A failed refresh keeps the last known counts instead.
 */
export function useRoleAvailability(
  opportunityId: string | undefined,
  loaderRoles: Role[] | undefined,
) {
  const [latest, setLatest] = useState<Availability | null>(null);
  const requestRef = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    if (!opportunityId || !loaderRoles) return;
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;

    try {
      const response = await fetch(
        `/api/volunteer/${encodeURIComponent(opportunityId)}/availability`,
        { signal: controller.signal },
      );
      if (!response.ok) return;
      const { remaining } = (await response.json()) as {
        remaining: Record<string, number>;
      };
      if (controller.signal.aborted) return;
      setLatest({ source: loaderRoles, remaining });
    } catch {
      // Offline, aborted or an unreadable response: keep the last known counts.
    }
  }, [opportunityId, loaderRoles]);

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

  const roles = useMemo(() => {
    if (!loaderRoles) return [];
    // Newer loader data supersedes counts fetched for the previous load.
    if (latest?.source !== loaderRoles) return loaderRoles;
    return loaderRoles.map((role) => ({
      ...role,
      remaining: latest.remaining[role.id] ?? role.remaining,
    }));
  }, [loaderRoles, latest]);

  return { roles, refresh };
}
