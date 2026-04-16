import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase, USE_MOCK } from "@/lib/supabase";
import { mockInvoices } from "@/api/mock/invoices";
import { sleep } from "@/lib/utils";
import type { Invoice, InvoiceLineItem } from "@/types";

const QUERY_KEY = ["invoices"] as const;

function dbToInvoice(row: any): Invoice {
  const lineItems: InvoiceLineItem[] = (row.invoice_line_items ?? []).map((li: any) => ({
    id: li.id,
    description: li.description,
    quantity: Number(li.quantity),
    unitPrice: Number(li.unit_price),
    total: Number(li.total),
  }));
  return {
    id: row.id,
    invoiceNumber: row.invoice_number,
    jobId: row.job_id ?? "",
    jobTitle: row.jobs?.title ?? "",
    client: row.client,
    status: row.status,
    issueDate: row.issue_date,
    dueDate: row.due_date,
    lineItems,
    subtotal: Number(row.subtotal),
    taxRate: Number(row.tax_rate),
    taxAmount: Number(row.tax_amount),
    total: Number(row.total),
    notes: row.notes ?? undefined,
  };
}

export function useInvoices() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: async (): Promise<Invoice[]> => {
      if (USE_MOCK) { await sleep(300); return mockInvoices; }
      const { data, error } = await supabase
        .from("invoices")
        .select("*, invoice_line_items(*), jobs(title)")
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map(dbToInvoice);
    },
  });
}

export function useInvoice(id: string) {
  return useQuery({
    queryKey: [...QUERY_KEY, id],
    queryFn: async () => {
      if (USE_MOCK) { await sleep(150); return mockInvoices.find((i) => i.id === id); }
      const { data, error } = await supabase
        .from("invoices")
        .select("*, invoice_line_items(*), jobs(title)")
        .eq("id", id)
        .single();
      if (error) return undefined;
      return dbToInvoice(data);
    },
    enabled: !!id,
  });
}

export function useCreateInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (invoice: Omit<Invoice, "id">) => {
      if (USE_MOCK) { await sleep(500); return { ...invoice, id: `inv_${Date.now()}` }; }

      // Insert invoice header
      const { data: inv, error: invErr } = await supabase.from("invoices").insert({
        invoice_number: invoice.invoiceNumber,
        job_id: invoice.jobId || null,
        client: invoice.client,
        status: invoice.status,
        issue_date: invoice.issueDate,
        due_date: invoice.dueDate,
        tax_rate: invoice.taxRate,
        notes: invoice.notes,
      }).select().single();
      if (invErr) throw new Error(invErr.message);

      // Insert line items (totals auto-recalculated by DB trigger)
      if (invoice.lineItems.length > 0) {
        const { error: liErr } = await supabase.from("invoice_line_items").insert(
          invoice.lineItems.map((li, idx) => ({
            invoice_id: inv.id,
            description: li.description,
            quantity: li.quantity,
            unit_price: li.unitPrice,
            sort_order: idx,
          }))
        );
        if (liErr) throw new Error(liErr.message);
      }

      return { ...invoice, id: inv.id };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}

export function useUpdateInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (updated: Partial<Invoice> & { id: string }) => {
      if (USE_MOCK) { await sleep(350); return updated; }
      const { error } = await supabase.from("invoices").update({
        status: updated.status,
        due_date: updated.dueDate,
        notes: updated.notes,
        pdf_url: (updated as any).pdfUrl,
      }).eq("id", updated.id);
      if (error) throw new Error(error.message);
      return updated;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}
