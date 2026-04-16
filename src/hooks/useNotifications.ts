import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase, USE_MOCK } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { toast } from "sonner";

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string | null;
  entityId: string | null;
  entityType: string | null;
  isRead: boolean;
  createdAt: string;
}

const QUERY_KEY = ["notifications"] as const;

// ─── Mock notifications for dev ───────────────────────────────────────────────
const MOCK_NOTIFICATIONS: AppNotification[] = [
  { id: "n1", type: "invoice_paid", title: "Invoice Paid", body: "Metro Infrastructure paid INV-2025-1002", entityId: null, entityType: "invoice", isRead: false, createdAt: new Date(Date.now() - 3600000).toISOString() },
  { id: "n2", type: "job_status_changed", title: "Job Status Updated", body: "HVAC Installation is now Completed", entityId: null, entityType: "job", isRead: false, createdAt: new Date(Date.now() - 7200000).toISOString() },
  { id: "n3", type: "invoice_overdue", title: "Overdue Invoice", body: "INV-2025-1003 from Pacific Contractors is overdue", entityId: null, entityType: "invoice", isRead: true, createdAt: new Date(Date.now() - 86400000).toISOString() },
  { id: "n4", type: "payroll_processed", title: "Payroll Processed", body: "Week 11 payroll has been processed", entityId: null, entityType: "payroll", isRead: true, createdAt: new Date(Date.now() - 172800000).toISOString() },
];

// ─── Hooks ────────────────────────────────────────────────────────────────────
export function useNotifications() {
  const userId = useAuthStore((s) => s.user?.id);

  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: async (): Promise<AppNotification[]> => {
      if (USE_MOCK || !userId) return MOCK_NOTIFICATIONS;
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) return [];
      return (data ?? []).map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        body: n.body,
        entityId: n.entity_id,
        entityType: n.entity_type,
        isRead: n.is_read,
        createdAt: n.created_at,
      }));
    },
    enabled: !!userId,
  });
}

export function useUnreadCount() {
  const { data: notifications = [] } = useNotifications();
  return notifications.filter((n) => !n.isRead).length;
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string | "all") => {
      if (USE_MOCK) return;
      if (ids === "all") {
        const userId = useAuthStore.getState().user?.id;
        if (!userId) return;
        await supabase.from("notifications").update({ is_read: true }).eq("user_id", userId);
      } else {
        await supabase.from("notifications").update({ is_read: true }).eq("id", ids);
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}

/**
 * useRealtimeNotifications — listens for new notifications pushed by DB triggers.
 * Shows a toast for each incoming notification.
 */
export function useRealtimeNotifications() {
  const userId = useAuthStore((s) => s.user?.id);
  const qc = useQueryClient();

  useEffect(() => {
    if (USE_MOCK || !userId) return;

    const channel = supabase
      .channel(`notifications-${userId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
        (payload) => {
          const n = payload.new as any;
          toast.info(n.title, { description: n.body ?? undefined });
          qc.invalidateQueries({ queryKey: QUERY_KEY });
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [userId, qc]);
}
