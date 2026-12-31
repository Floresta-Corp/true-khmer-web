import assert from "node:assert/strict";
import { test } from "node:test";
import type {
  ApiNotification,
  NotificationsResult,
} from "~/features/notifications/types";
import {
  hasMoreNotifications,
  hidePointsNotifications,
} from "./notification-visibility";

function notification(id: string, type: string): ApiNotification {
  return {
    id,
    title: id,
    body: "",
    imageUrl: null,
    type,
    data: null,
    isRead: false,
    readAt: null,
    createdAt: "2026-12-31T00:00:00.000Z",
    updatedAt: "2026-12-31T00:00:00.000Z",
  };
}

const result: NotificationsResult = {
  ok: true,
  notifications: [notification("a", "forum"), notification("b", "points")],
  total: 2,
  page: 1,
  limit: 20,
  unreadCounts: {
    forum: 1,
    blog: 0,
    profile_view: 0,
    new_message: 0,
    achievement: 0,
    event_reminder: 0,
    application: 0,
    launchpad_update: 0,
    points: 3,
    system: 0,
  },
};

test("points leave both the list and the unread count", () => {
  const hidden = hidePointsNotifications(result);
  assert.deepEqual(
    hidden.notifications.map((n) => n.id),
    ["a"],
  );
  assert.equal(hidden.unreadCounts.points, 0);
  assert.equal(hidden.unreadCounts.forum, 1);
});

test("paging stops at the last page even when rows were hidden", () => {
  assert.equal(hasMoreNotifications({ page: 1, limit: 20, total: 41 }), true);
  assert.equal(hasMoreNotifications({ page: 2, limit: 20, total: 41 }), true);
  assert.equal(hasMoreNotifications({ page: 3, limit: 20, total: 41 }), false);
  assert.equal(hasMoreNotifications(hidePointsNotifications(result)), false);
});
