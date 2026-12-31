import type { NotificationsResult } from "~/features/notifications/types";

/**
 * Drops points notifications from a fetched page and from the unread counts.
 * The API does this too; this covers an API that predates the points switch or
 * whose cached switches differ from ours. `total` stays as the API sent it,
 * since it can't be corrected from a single page.
 */
export function hidePointsNotifications(
  result: NotificationsResult,
): NotificationsResult {
  return {
    ...result,
    notifications: result.notifications.filter((n) => n.type !== "points"),
    unreadCounts: { ...result.unreadCounts, points: 0 },
  };
}

/**
 * Goes by pages requested, not rows shown: a page can show fewer rows than the
 * API counted, and comparing rows with `total` would then never stop loading.
 */
export function hasMoreNotifications({
  page,
  limit,
  total,
}: Pick<NotificationsResult, "page" | "limit" | "total">) {
  return page * limit < total;
}
