import { supabase } from "@/lib/supabase/client";
import type { Notification, NotificationKind } from "@/stores/notificationsStore";
import { useNotificationsStore } from "@/stores/notificationsStore";

export type UserAppNotificationRow = {
  id: string;
  user_id: string;
  category: string;
  title: string;
  body: string;
  link_path: string | null;
  read_at: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
};

function kindForCategory(category: string, title: string): NotificationKind {
  const t = title.toLowerCase();
  if (t.includes("congratulations") || t.includes("unlocked")) return "success";
  if (category === "commerce") return "info";
  if (t.includes("almost")) return "info";
  return "info";
}

export function mapUserAppNotificationRow(row: UserAppNotificationRow): Notification {
  return {
    id: row.id,
    kind: kindForCategory(row.category, row.title),
    title: row.title,
    body: row.body,
    createdAt: new Date(row.created_at).getTime(),
    readAt: row.read_at ? new Date(row.read_at).getTime() : undefined,
    href: row.link_path ?? undefined,
    source: "supabase",
  };
}

export async function fetchUserAppNotifications(limit = 50): Promise<Notification[]> {
  const { data, error } = await (supabase as unknown as { rpc: (fn: string, args: object) => Promise<{ data: UserAppNotificationRow[] | null; error: { message: string } | null }> }).rpc(
    "list_user_app_notifications",
    { p_limit: limit },
  );
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapUserAppNotificationRow);
}

export async function markUserAppNotificationRead(notificationId: string): Promise<void> {
  const { error } = await (supabase as unknown as { rpc: (fn: string, args: object) => Promise<{ error: { message: string } | null }> }).rpc(
    "mark_user_app_notification_read",
    { p_notification_id: notificationId },
  );
  if (error) throw new Error(error.message);
}

export async function hydrateUserAppNotifications(userId: string): Promise<void> {
  const store = useNotificationsStore.getState();
  if (store.userId !== userId) return;
  try {
    const items = await fetchUserAppNotifications();
    if (useNotificationsStore.getState().userId !== userId) return;
    useNotificationsStore.getState().replaceFromServer(items);
    useNotificationsStore.setState({ seeded: true });
  } catch (error) {
    console.error("Failed to load user notifications", error);
  }
}

export function subscribeUserAppNotifications(userId: string): () => void {
  const channel = supabase
    .channel(`user-app-notifications-${userId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "user_app_notifications",
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        const row = payload.new as UserAppNotificationRow;
        useNotificationsStore.getState().upsertServer(mapUserAppNotificationRow(row));
      },
    )
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "user_app_notifications",
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        const row = payload.new as UserAppNotificationRow;
        useNotificationsStore.getState().upsertServer(mapUserAppNotificationRow(row));
      },
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}