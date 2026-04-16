import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase, USE_MOCK } from "@/lib/supabase";
import { toast } from "sonner";

/**
 * useRealtimeJobs — subscribes to Supabase Realtime changes on the jobs table.
 * Automatically invalidates the React Query cache so the UI stays in sync.
 */
export function useRealtimeJobs() {
  const qc = useQueryClient();

  useEffect(() => {
    if (USE_MOCK) return;

    const channel = supabase
      .channel("jobs-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "jobs" }, (payload) => {
        qc.invalidateQueries({ queryKey: ["jobs"] });

        if (payload.eventType === "UPDATE") {
          const job = payload.new as any;
          toast.info(`Job updated: ${job.title} → ${job.status}`);
        } else if (payload.eventType === "INSERT") {
          toast.success(`New job created: ${(payload.new as any).title}`);
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [qc]);
}

/**
 * useRealtimeInvoices — subscribes to invoice changes.
 */
export function useRealtimeInvoices() {
  const qc = useQueryClient();

  useEffect(() => {
    if (USE_MOCK) return;

    const channel = supabase
      .channel("invoices-changes")
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "invoices" }, (payload) => {
        qc.invalidateQueries({ queryKey: ["invoices"] });
        const inv = payload.new as any;
        if (inv.status === "Paid") toast.success(`Invoice paid: ${inv.invoice_number}`);
        if (inv.status === "Overdue") toast.warning(`Invoice overdue: ${inv.invoice_number}`);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [qc]);
}

/**
 * useRealtimeContractors — subscribes to contractor status changes.
 */
export function useRealtimeContractors() {
  const qc = useQueryClient();

  useEffect(() => {
    if (USE_MOCK) return;

    const channel = supabase
      .channel("contractors-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "contractors" }, () => {
        qc.invalidateQueries({ queryKey: ["contractors"] });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [qc]);
}

/**
 * useRealtimeActivityFeed — subscribes to the activity feed.
 */
export function useRealtimeActivityFeed() {
  const qc = useQueryClient();

  useEffect(() => {
    if (USE_MOCK) return;

    const channel = supabase
      .channel("activity-changes")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "activity_feed" }, () => {
        qc.invalidateQueries({ queryKey: ["activity"] });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [qc]);
}

/**
 * useRealtimeBills — subscribes to AP bill changes.
 */
export function useRealtimeBills() {
  const qc = useQueryClient();

  useEffect(() => {
    if (USE_MOCK) return;

    const channel = supabase
      .channel("bills-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "bills" }, (payload) => {
        qc.invalidateQueries({ queryKey: ["bills"] });
        if (payload.eventType === "UPDATE") {
          const b = payload.new as any;
          if (b.status === "Paid") toast.success(`Bill paid: ${b.bill_number}`);
          if (b.status === "Overdue") toast.warning(`Bill overdue: ${b.bill_number}`);
        }
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "bill_payments" }, () => {
        qc.invalidateQueries({ queryKey: ["bills"] });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [qc]);
}

/**
 * useRealtimeWaivers — subscribes to waiver changes.
 */
export function useRealtimeWaivers() {
  const qc = useQueryClient();

  useEffect(() => {
    if (USE_MOCK) return;

    const channel = supabase
      .channel("waivers-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "waivers" }, (payload) => {
        qc.invalidateQueries({ queryKey: ["waivers"] });
        if (payload.eventType === "UPDATE") {
          const w = payload.new as any;
          if (w.status === "Signed") toast.success(`Waiver signed: ${w.waiver_number}`);
          if (w.status === "Expired") toast.warning(`Waiver expired: ${w.waiver_number}`);
        } else if (payload.eventType === "INSERT") {
          toast.info(`New waiver requested: ${(payload.new as any).waiver_number}`);
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [qc]);
}

/**
 * useAllRealtime — convenience hook that sets up all realtime subscriptions at once.
 * Call this once at the top level (e.g. in AppLayout).
 */
export function useAllRealtime() {
  useRealtimeJobs();
  useRealtimeInvoices();
  useRealtimeContractors();
  useRealtimeActivityFeed();
  useRealtimeWaivers();
  useRealtimeBills();
}
