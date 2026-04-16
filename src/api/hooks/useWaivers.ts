import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase, USE_MOCK } from "@/lib/supabase";
import { mockWaivers } from "@/api/mock/waivers";
import { sleep } from "@/lib/utils";
import type { Waiver, WaiverStatus } from "@/types";

const QUERY_KEY = ["waivers"] as const;

// ─── Shape mapper ─────────────────────────────────────────────────────────────
function dbWaiverToWaiver(row: any): Waiver {
  return {
    id: row.id,
    waiverNumber: row.waiver_number,
    type: row.type,
    status: row.status,
    jobId: row.job_id ?? undefined,
    jobTitle: row.jobs?.title ?? undefined,
    invoiceId: row.invoice_id ?? undefined,
    invoiceNumber: row.invoices?.invoice_number ?? undefined,
    contractorId: row.contractor_id,
    contractorName: row.contractors?.name ?? row.claimant_name,
    claimantName: row.claimant_name,
    ownerName: row.owner_name,
    propertyAddress: row.property_address ?? undefined,
    throughDate: row.through_date,
    paymentAmount: Number(row.payment_amount),
    exceptions: row.exceptions ?? undefined,
    requestedDate: row.requested_date,
    sentDate: row.sent_date ?? undefined,
    signedDate: row.signed_date ?? undefined,
    expiryDate: row.expiry_date ?? undefined,
    documentUrl: row.document_url ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// ─── Fetch helpers ─────────────────────────────────────────────────────────────
async function fetchWaiversFromSupabase(): Promise<Waiver[]> {
  const { data, error } = await supabase
    .from("waivers")
    .select(`
      *,
      jobs(title),
      invoices(invoice_number),
      contractors(name)
    `)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(dbWaiverToWaiver);
}

// ─── Hooks ────────────────────────────────────────────────────────────────────
export function useWaivers() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      if (USE_MOCK) { await sleep(300); return mockWaivers; }
      return fetchWaiversFromSupabase();
    },
  });
}

export function useWaiver(id: string) {
  return useQuery({
    queryKey: [...QUERY_KEY, id],
    queryFn: async () => {
      if (USE_MOCK) { await sleep(200); return mockWaivers.find((w) => w.id === id); }
      const { data, error } = await supabase
        .from("waivers")
        .select(`*, jobs(title), invoices(invoice_number), contractors(name)`)
        .eq("id", id)
        .single();
      if (error) return undefined;
      return dbWaiverToWaiver(data);
    },
    enabled: !!id,
  });
}

export type CreateWaiverInput = Omit<
  Waiver,
  "id" | "waiverNumber" | "createdAt" | "updatedAt" | "contractorName" | "jobTitle" | "invoiceNumber"
>;

export function useCreateWaiver() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateWaiverInput) => {
      if (USE_MOCK) {
        await sleep(500);
        const mock: Waiver = {
          ...input,
          id: `wvr_${Date.now()}`,
          waiverNumber: `WVR-2025-${String(mockWaivers.length + 1).padStart(4, "0")}`,
          contractorName: input.claimantName,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        mockWaivers.unshift(mock);
        return mock;
      }
      const { data, error } = await supabase
        .from("waivers")
        .insert({
          type: input.type,
          status: input.status,
          job_id: input.jobId ?? null,
          invoice_id: input.invoiceId ?? null,
          contractor_id: input.contractorId,
          claimant_name: input.claimantName,
          owner_name: input.ownerName,
          property_address: input.propertyAddress ?? null,
          through_date: input.throughDate,
          payment_amount: input.paymentAmount,
          exceptions: input.exceptions ?? null,
          requested_date: input.requestedDate,
          sent_date: input.sentDate ?? null,
          signed_date: input.signedDate ?? null,
          expiry_date: input.expiryDate ?? null,
          document_url: input.documentUrl ?? null,
          notes: input.notes ?? null,
        })
        .select(`*, jobs(title), invoices(invoice_number), contractors(name)`)
        .single();
      if (error) throw new Error(error.message);
      return dbWaiverToWaiver(data);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}

export function useUpdateWaiver() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (updated: Partial<Waiver> & { id: string }) => {
      if (USE_MOCK) {
        await sleep(400);
        const idx = mockWaivers.findIndex((w) => w.id === updated.id);
        if (idx !== -1) mockWaivers[idx] = { ...mockWaivers[idx], ...updated };
        return updated;
      }
      const patch: Record<string, any> = {};
      if (updated.type !== undefined) patch.type = updated.type;
      if (updated.status !== undefined) patch.status = updated.status;
      if (updated.claimantName !== undefined) patch.claimant_name = updated.claimantName;
      if (updated.ownerName !== undefined) patch.owner_name = updated.ownerName;
      if (updated.propertyAddress !== undefined) patch.property_address = updated.propertyAddress;
      if (updated.throughDate !== undefined) patch.through_date = updated.throughDate;
      if (updated.paymentAmount !== undefined) patch.payment_amount = updated.paymentAmount;
      if (updated.exceptions !== undefined) patch.exceptions = updated.exceptions;
      if (updated.sentDate !== undefined) patch.sent_date = updated.sentDate;
      if (updated.signedDate !== undefined) patch.signed_date = updated.signedDate;
      if (updated.expiryDate !== undefined) patch.expiry_date = updated.expiryDate;
      if (updated.documentUrl !== undefined) patch.document_url = updated.documentUrl;
      if (updated.notes !== undefined) patch.notes = updated.notes;
      if (updated.invoiceId !== undefined) patch.invoice_id = updated.invoiceId;

      const { error } = await supabase.from("waivers").update(patch).eq("id", updated.id);
      if (error) throw new Error(error.message);
      return updated;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}

export function useUpdateWaiverStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status, date }: { id: string; status: WaiverStatus; date?: string }) => {
      if (USE_MOCK) {
        await sleep(300);
        const idx = mockWaivers.findIndex((w) => w.id === id);
        if (idx !== -1) {
          mockWaivers[idx].status = status;
          if (status === "Sent" && date) mockWaivers[idx].sentDate = date;
          if (status === "Signed" && date) mockWaivers[idx].signedDate = date;
        }
        return { id, status };
      }
      const patch: Record<string, any> = { status };
      if (status === "Sent" && date) patch.sent_date = date;
      if (status === "Signed" && date) patch.signed_date = date;
      const { error } = await supabase.from("waivers").update(patch).eq("id", id);
      if (error) throw new Error(error.message);
      return { id, status };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}

export function useDeleteWaiver() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (USE_MOCK) {
        await sleep(300);
        const idx = mockWaivers.findIndex((w) => w.id === id);
        if (idx !== -1) mockWaivers.splice(idx, 1);
        return id;
      }
      const { error } = await supabase.from("waivers").delete().eq("id", id);
      if (error) throw new Error(error.message);
      return id;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}
