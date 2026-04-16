import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase, USE_MOCK } from "@/lib/supabase";
import { mockBills } from "@/api/mock/bills";
import { mockVendors } from "@/api/mock/vendors";
import { sleep } from "@/lib/utils";
import type {
  Bill, BillLineItem, BillPayment, BillStatus,
  Vendor, PaymentMethod, VendorCategory,
} from "@/types";

const BILLS_KEY = ["bills"] as const;
const VENDORS_KEY = ["vendors"] as const;

// ─── Mappers ──────────────────────────────────────────────────────────────────
function dbToBill(row: any): Bill {
  const lineItems: BillLineItem[] = (row.bill_line_items ?? []).map((li: any) => ({
    id: li.id,
    description: li.description,
    quantity: Number(li.quantity),
    unitPrice: Number(li.unit_price),
    total: Number(li.total),
  }));
  const payments: BillPayment[] = (row.bill_payments ?? []).map((p: any) => ({
    id: p.id,
    billId: p.bill_id,
    paymentDate: p.payment_date,
    amount: Number(p.amount),
    method: p.method,
    reference: p.reference ?? undefined,
    notes: p.notes ?? undefined,
    createdAt: p.created_at,
  }));
  return {
    id: row.id,
    billNumber: row.bill_number,
    vendorId: row.vendor_id,
    vendorName: row.vendor_name,
    jobId: row.job_id ?? undefined,
    jobTitle: row.jobs?.title ?? undefined,
    status: row.status,
    category: row.category,
    referenceNumber: row.reference_number ?? undefined,
    issueDate: row.issue_date,
    dueDate: row.due_date,
    lineItems,
    subtotal: Number(row.subtotal),
    taxRate: Number(row.tax_rate),
    taxAmount: Number(row.tax_amount),
    total: Number(row.total),
    amountPaid: Number(row.amount_paid),
    amountDue: Number(row.amount_due),
    pdfUrl: row.pdf_url ?? undefined,
    notes: row.notes ?? undefined,
    payments,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function dbToVendor(row: any): Vendor {
  return {
    id: row.id,
    name: row.name,
    email: row.email ?? undefined,
    phone: row.phone ?? undefined,
    address: row.address ?? undefined,
    paymentTerms: row.payment_terms,
    category: row.category,
    taxId: row.tax_id ?? undefined,
    notes: row.notes ?? undefined,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// ─── Vendors ──────────────────────────────────────────────────────────────────
export function useVendors() {
  return useQuery({
    queryKey: VENDORS_KEY,
    queryFn: async (): Promise<Vendor[]> => {
      if (USE_MOCK) { await sleep(200); return mockVendors; }
      const { data, error } = await supabase
        .from("vendors")
        .select("*")
        .eq("is_active", true)
        .order("name");
      if (error) throw new Error(error.message);
      return (data ?? []).map(dbToVendor);
    },
  });
}

export function useCreateVendor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: Omit<Vendor, "id" | "createdAt" | "updatedAt">) => {
      if (USE_MOCK) {
        await sleep(400);
        const mock: Vendor = { ...v, id: `ven_${Date.now()}`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
        mockVendors.push(mock);
        return mock;
      }
      const { data, error } = await supabase.from("vendors").insert({
        name: v.name, email: v.email, phone: v.phone, address: v.address,
        payment_terms: v.paymentTerms, category: v.category,
        tax_id: v.taxId, notes: v.notes, is_active: v.isActive,
      }).select().single();
      if (error) throw new Error(error.message);
      return dbToVendor(data);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: VENDORS_KEY }),
  });
}

export function useUpdateVendor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: Partial<Vendor> & { id: string }) => {
      if (USE_MOCK) { await sleep(300); return v; }
      const { error } = await supabase.from("vendors").update({
        name: v.name, email: v.email, phone: v.phone, address: v.address,
        payment_terms: v.paymentTerms, category: v.category,
        tax_id: v.taxId, notes: v.notes, is_active: v.isActive,
      }).eq("id", v.id);
      if (error) throw new Error(error.message);
      return v;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: VENDORS_KEY }),
  });
}

// ─── Bills ────────────────────────────────────────────────────────────────────
export function useBills() {
  return useQuery({
    queryKey: BILLS_KEY,
    queryFn: async (): Promise<Bill[]> => {
      if (USE_MOCK) { await sleep(300); return mockBills; }
      const { data, error } = await supabase
        .from("bills")
        .select("*, bill_line_items(*), bill_payments(*), jobs(title)")
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map(dbToBill);
    },
  });
}

export function useBill(id: string) {
  return useQuery({
    queryKey: [...BILLS_KEY, id],
    queryFn: async () => {
      if (USE_MOCK) { await sleep(150); return mockBills.find((b) => b.id === id); }
      const { data, error } = await supabase
        .from("bills")
        .select("*, bill_line_items(*), bill_payments(*), jobs(title)")
        .eq("id", id)
        .single();
      if (error) return undefined;
      return dbToBill(data);
    },
    enabled: !!id,
  });
}

export type CreateBillInput = {
  vendorId: string;
  vendorName: string;
  jobId?: string;
  category: VendorCategory;
  referenceNumber?: string;
  issueDate: string;
  dueDate: string;
  taxRate: number;
  notes?: string;
  lineItems: Omit<BillLineItem, "id" | "total">[];
};

export function useCreateBill() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateBillInput) => {
      if (USE_MOCK) {
        await sleep(500);
        const lineItems: BillLineItem[] = input.lineItems.map((li, i) => ({
          id: `bli_${Date.now()}_${i}`,
          description: li.description,
          quantity: li.quantity,
          unitPrice: li.unitPrice,
          total: Math.round(li.quantity * li.unitPrice * 100) / 100,
        }));
        const subtotal = lineItems.reduce((s, li) => s + li.total, 0);
        const taxAmount = Math.round(subtotal * input.taxRate * 100) / 100;
        const total = Math.round((subtotal + taxAmount) * 100) / 100;
        const bill: Bill = {
          id: `bil_${Date.now()}`,
          billNumber: `BIL-2025-${String(mockBills.length + 1).padStart(4, "0")}`,
          ...input,
          status: "Draft",
          lineItems,
          subtotal: Math.round(subtotal * 100) / 100,
          taxAmount,
          total,
          amountPaid: 0,
          amountDue: total,
          payments: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        mockBills.unshift(bill);
        return bill;
      }
      const { data: bill, error } = await supabase.from("bills").insert({
        vendor_id: input.vendorId, vendor_name: input.vendorName,
        job_id: input.jobId ?? null, category: input.category,
        reference_number: input.referenceNumber ?? null,
        issue_date: input.issueDate, due_date: input.dueDate,
        tax_rate: input.taxRate, notes: input.notes ?? null,
      }).select().single();
      if (error) throw new Error(error.message);

      if (input.lineItems.length > 0) {
        const { error: liErr } = await supabase.from("bill_line_items").insert(
          input.lineItems.map((li, idx) => ({
            bill_id: bill.id,
            description: li.description,
            quantity: li.quantity,
            unit_price: li.unitPrice,
            sort_order: idx,
          }))
        );
        if (liErr) throw new Error(liErr.message);
      }
      return bill;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: BILLS_KEY }),
  });
}

export function useUpdateBillStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: BillStatus }) => {
      if (USE_MOCK) {
        await sleep(300);
        const idx = mockBills.findIndex((b) => b.id === id);
        if (idx !== -1) mockBills[idx].status = status;
        return { id, status };
      }
      const { error } = await supabase.from("bills").update({ status }).eq("id", id);
      if (error) throw new Error(error.message);
      return { id, status };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: BILLS_KEY }),
  });
}

export function useUpdateBill() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (updated: Partial<Bill> & { id: string }) => {
      if (USE_MOCK) {
        await sleep(300);
        const idx = mockBills.findIndex((b) => b.id === updated.id);
        if (idx !== -1) mockBills[idx] = { ...mockBills[idx], ...updated };
        return updated;
      }
      const { error } = await supabase.from("bills").update({
        category: updated.category,
        reference_number: updated.referenceNumber,
        due_date: updated.dueDate,
        notes: updated.notes,
        status: updated.status,
      }).eq("id", updated.id);
      if (error) throw new Error(error.message);
      return updated;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: BILLS_KEY }),
  });
}

export function useDeleteBill() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (USE_MOCK) {
        await sleep(300);
        const idx = mockBills.findIndex((b) => b.id === id);
        if (idx !== -1) mockBills.splice(idx, 1);
        return id;
      }
      const { error } = await supabase.from("bills").delete().eq("id", id);
      if (error) throw new Error(error.message);
      return id;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: BILLS_KEY }),
  });
}

export type RecordPaymentInput = {
  billId: string;
  paymentDate: string;
  amount: number;
  method: PaymentMethod;
  reference?: string;
  notes?: string;
};

export function useRecordPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: RecordPaymentInput) => {
      if (USE_MOCK) {
        await sleep(400);
        const bill = mockBills.find((b) => b.id === input.billId);
        if (bill) {
          const payment: BillPayment = {
            id: `pay_${Date.now()}`,
            billId: input.billId,
            paymentDate: input.paymentDate,
            amount: input.amount,
            method: input.method,
            reference: input.reference,
            notes: input.notes,
            createdAt: new Date().toISOString(),
          };
          bill.payments.push(payment);
          bill.amountPaid = Math.round((bill.amountPaid + input.amount) * 100) / 100;
          bill.amountDue = Math.round((bill.total - bill.amountPaid) * 100) / 100;
          bill.status = bill.amountPaid >= bill.total ? "Paid" : "Partial";
        }
        return input;
      }
      const { error } = await supabase.from("bill_payments").insert({
        bill_id: input.billId,
        payment_date: input.paymentDate,
        amount: input.amount,
        method: input.method,
        reference: input.reference ?? null,
        notes: input.notes ?? null,
      });
      if (error) throw new Error(error.message);
      return input;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: BILLS_KEY }),
  });
}
