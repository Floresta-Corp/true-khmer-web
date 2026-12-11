import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { type NavigateFunction } from "react-router";
import { useNavigate } from "~/lib/i18n/navigation";
import { Bell, Flag, Newspaper, ShieldAlert } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  createNotificationToastGroup,
  summarizeLines,
  type NotificationToastOptions,
} from "~/components/notification-toast";
import {
  getAdminNotificationRoute,
  resolveAdminNotificationIcon,
  type AdminNotificationIconName,
} from "~/features/admin/notifications/types";
import type { AdminNotification } from "~/features/admin/notifications/types";

const ADMIN_TOAST_ICON_MAP: Record<AdminNotificationIconName, LucideIcon> = {
  Flag,
  Newspaper,
  ShieldAlert,
  Bell,
};

// Accent gradient per notification type; reports read as urgent, blog uses
// its editorial palette, and everything else uses the brand primary.
function adminToastAccent(type: string) {
  if (type === "content_report") return "from-rose-500 to-orange-500";
  if (type === "blog") return "from-[#1C97D4] to-[#243D95]";
  return "from-[#2F6FE4] to-[#1E5AD0]";
}

// One notification keeps its own card; a burst becomes one card listing the
// titles, styled by their type when they all share one.
function summarizeAdminNotifications(
  items: AdminNotification[],
  navigate: NavigateFunction,
): NotificationToastOptions {
  const types = new Set(items.map((notif) => notif.type));
  const [sharedType] = types;
  const type = types.size === 1 ? sharedType : "system";
  const Icon = ADMIN_TOAST_ICON_MAP[resolveAdminNotificationIcon(type)];

  if (items.length === 1) {
    const [notif] = items;
    const route = getAdminNotificationRoute(notif);
    return {
      icon: <Icon className="size-5" />,
      title: notif.title,
      body: notif.body,
      accentClassName: adminToastAccent(notif.type),
      onView: route ? () => navigate(route) : undefined,
    };
  }

  return {
    icon: <Icon className="size-5" />,
    title: `${items.length} new notifications`,
    body: summarizeLines(items.map((notif) => notif.title)).join(" · "),
    accentClassName: adminToastAccent(type),
    onView: () => navigate("/tk-admin/notifications"),
    actionLabel: "View all",
  };
}

export type { AdminNotification } from "~/features/admin/notifications/types";

interface AdminNotificationContextValue {
  unreadCount: number;
  setUnreadCount: Dispatch<SetStateAction<number>>;
  recentNotifications: AdminNotification[];
  setRecentNotifications: Dispatch<SetStateAction<AdminNotification[]>>;
}

const defaultValue: AdminNotificationContextValue = {
  unreadCount: 0,
  setUnreadCount: () => {},
  recentNotifications: [],
  setRecentNotifications: () => {},
};

const AdminNotificationContext =
  createContext<AdminNotificationContextValue>(defaultValue);

export function useAdminNotifications() {
  return useContext(AdminNotificationContext);
}

interface Props {
  children: ReactNode;
  /** Pass false to skip SSE entirely (e.g. unauthenticated) */
  enabled?: boolean;
}

export function AdminNotificationProvider({ children, enabled = true }: Props) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifications, setRecentNotifications] = useState<
    AdminNotification[]
  >([]);
  const esRef = useRef<EventSource | null>(null);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const attemptRef = useRef(0);
  const seenRef = useRef<Set<string>>(new Set());
  const navigate = useNavigate();

  // Fetch initial unread count
  useEffect(() => {
    if (!enabled) return;
    fetch("/api/admin/notifications?limit=1&page=1")
      .then((r) => r.json())
      .then((d) => {
        if (typeof d?.unreadCount === "number") setUnreadCount(d.unreadCount);
      })
      .catch(() => {});
  }, [enabled]);

  // Global SSE → toasts, always active for authenticated admins
  useEffect(() => {
    if (!enabled) return;

    const pushToast = createNotificationToastGroup<AdminNotification>((items) =>
      summarizeAdminNotifications(items, navigate),
    );

    function connect() {
      const es = new EventSource("/api/admin/notifications/stream");
      esRef.current = es;

      es.addEventListener("notification", (e) => {
        try {
          const notif = JSON.parse(e.data) as AdminNotification;
          // Ignore events the server replays after a reconnect so we don't
          // double-toast or over-count the unread badge.
          if (seenRef.current.has(notif.id)) return;
          seenRef.current.add(notif.id);
          pushToast(notif);
          setUnreadCount((c) => c + 1);
          setRecentNotifications((prev) => [notif, ...prev.slice(0, 9)]);
        } catch {
          // ignore parse errors
        }
      });

      es.addEventListener("ping", () => {});

      es.onopen = () => {
        attemptRef.current = 0;
      };

      es.onerror = () => {
        es.close();
        // Exponential backoff (3s → 6s → … capped at 30s) so a persistently
        // failing stream (e.g. expired auth) doesn't hammer the endpoint.
        const delay = Math.min(30_000, 3_000 * 2 ** attemptRef.current);
        attemptRef.current += 1;
        retryRef.current = setTimeout(connect, delay);
      };
    }

    connect();

    return () => {
      if (retryRef.current) clearTimeout(retryRef.current);
      esRef.current?.close();
    };
  }, [enabled]);

  return (
    <AdminNotificationContext.Provider
      value={{
        unreadCount,
        setUnreadCount,
        recentNotifications,
        setRecentNotifications,
      }}
    >
      {children}
    </AdminNotificationContext.Provider>
  );
}
