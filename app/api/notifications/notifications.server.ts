import { apiRequestWithSession } from "~/lib/server/api-client.server";
import { getFeatures } from "~/lib/server/features.server";
import { hidePointsNotifications } from "~/features/notifications/lib/notification-visibility";
import type { NotificationsResult } from "~/features/notifications/types";

export type MarkAsReadResult = {
  ok: boolean;
};

export async function getNotifications(
  request: Request,
  page: number,
  limit: number,
  unreadOnly?: boolean,
  type?: string,
  archived?: boolean,
): Promise<NotificationsResult> {
  const params = new URLSearchParams();
  params.append("page", String(page));
  params.append("limit", String(limit));
  if (unreadOnly !== undefined) params.append("unreadOnly", String(unreadOnly));
  if (type !== undefined) params.append("type", type);
  if (archived !== undefined) params.append("archived", String(archived));

  const [result, features] = await Promise.all([
    apiRequestWithSession<NotificationsResult>(
      request,
      `/notifications?${params.toString()}`,
    ),
    getFeatures(request),
  ]);

  return features.points ? result.data : hidePointsNotifications(result.data);
}

export async function markNotificationsRead(
  request: Request,
  notificationIds: string[],
): Promise<MarkAsReadResult> {
  const result = await apiRequestWithSession<MarkAsReadResult>(
    request,
    `/notifications/read`,
    {
      method: "PATCH",
      body: { notificationIds },
    },
  );

  return result.data;
}

export async function markAllNotificationsRead(
  request: Request,
): Promise<MarkAsReadResult> {
  const result = await apiRequestWithSession<MarkAsReadResult>(
    request,
    `/notifications/read/all`,
    {
      method: "PATCH",
    },
  );

  return result.data;
}
