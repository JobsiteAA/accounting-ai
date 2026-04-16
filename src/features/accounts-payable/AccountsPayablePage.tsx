import { useState, useMemo } from "react";
import {
  Plus, AlertTriangle, CheckCircle2, Clock, XCircle,
  MoreHorizontal, Eye, DollarSign, Building2, Trash2, ChevronRight,
} from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  useBills, useCreateBill, useUpdateBillStatus, useDeleteBill, useRecordPayment,
  useVendors, useCreateVendor,
} from "@/api/hooks/useBills";
import { useJobs } from "@/api/hooks/useJobs";
import { DataTable } from "@/components/shared/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import type {
  Bill, BillStatus, VendorCategory, PaymentMethod, Vendor, BillLineItem,
} from "@/types";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// ─── Constants ────────────────────────────────────────────────────────────────
const CATEGORIES: VendorCategory[] = [
  "Materials", "Labor", "Equipment", "Subcontractor", "Overhead", "Utilities", "Insurance", "Other",
];
const PAYMENT_METHODS: PaymentMethod[] = ["ACH", "Check", "Wire", "Credit Card", "Cash"];
const PAYMENT_TERMS = [15, 30, 45, 60, 90];

const STATUS_CONFIG: Record<BillStatus, { label: string; variant: any; icon: React.ElementType }> = {
  Draft:     { label: "Draft",     variant: "secondary",   icon: Clock },
  Approved:  { label: "Approved",  variant: "info",        icon: CheckCircle2 },
  Scheduled: { label: "Scheduled", variant: "info",        icon: Clock },
  Partial:   { label: "Partial",   variant: "warning",     icon: DollarSign },
  Paid:      { label: "Paid",      variant: "success",     icon: CheckCircle2 },
  Overdue:   { label: "Overdue",   variant: "destructive", icon: AlertTriangle },
  Voided:    { label: "Voided",    variant: "outline",     icon: XCircle },
};

// ─── Aging helpers ────────────────────────────────────────────────────────────
function daysOverdue(dueDateStr: string): number {
  return Math.floor((Date.now() - new Date(dueDateStr).getTime()) / (1000 * 60 * 60 * 24));
}

function agingBucket(bill: Bill): "current" | "1-30" | "31-60" | "61-90" | "90+" {
  if (bill.status === "Paid" || bill.status === "Voided") return "current";
  const days = daysOverdue(bill.dueDate);
  if (days <= 0) return "current";
  if (days <= 30) return "1-30";
  if (days <= 60) return "31-60";
  if (days <= 90) return "61-90";
  return "90+";
}

// ─── Schemas ──────────────────────────────────────────────────────────────────
const billSchema = z.object({
  vendorId: z.string().min(1, "Vendor is required"),
  category: z.enum(["Materials","Labor","Equipment","Subcontractor","Overhead","Utilities","Insurance","Other"]),
  referenceNumber: z.string().optional(),
  issueDate: z.string().min(1),
  dueDate: z.string().min(1, "Due date is required"),
  taxRate: z.coerce.number().min(0).max(1),
  notes: z.string().optional(),
  jobId: z.string().optional(),
});
type BillFormValues = z.infer<typeof billSchema>;

const paymentSchema = z.object({
  paymentDate: z.string().min(1),
  amount: z.coerce.number().positive("Must be positive"),
  method: z.enum(["ACH","Check","Wire","Credit Card","Cash"]),
  reference: z.string().optional(),
  notes: z.string().optional(),
});
type PaymentFormValues = z.infer<typeof paymentSchema>;

const vendorSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  address: z.string().optional(),
  paymentTerms: z.coerce.number().int().positive(),
  category: z.enum(["Materials","Labor","Equipment","Subcontractor","Overhead","Utilities","Insurance","Other"]),
  taxId: z.string().optional(),
  notes: z.string().optional(),
});
type VendorFormValues = z.infer<typeof vendorSchema>;

// ─── Sub-components ───────────────────────────────────────────────────────────
function AgingCard({
  label, amount, count, accent,
}: { label: string; amount: number; count: number; accent: string }) {
  return (
    <div className={cn("rounded-lg border p-4 space-y-1", accent)}>
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</p>
      <p className="text-xl font-bold">{formatCurrency(amount)}</p>
      <p className="text-xs text-muted-foreground">{count} bill{count !== 1 ? "s" : ""}</p>
    </div>
  );
}

function LineItemEditor({
  items, onChange,
}: { items: Omit<BillLineItem, "id" | "total">[]; onChange: (items: Omit<BillLineItem, "id" | "total">[]) => void }) {
  function update(idx: number, field: keyof Omit<BillLineItem, "id" | "total">, val: string) {
    const next = items.map((li, i) => i === idx ? { ...li, [field]: field === "description" ? val : Number(val) } : li);
    onChange(next);
  }
  function add() {
    onChange([...items, { description: "", quantity: 1, unitPrice: 0 }]);
  }
  function remove(idx: number) {
    onChange(items.filter((_, i) => i !== idx));
  }
  return (
    <div className="space-y-2">
      {items.map((li, idx) => (
        <div key={idx} className="grid grid-cols-[1fr_80px_100px_28px] gap-2 items-center">
          <Input
            value={li.description}
            onChange={(e) => update(idx, "description", e.target.value)}
            placeholder="Description"
            className="text-sm"
          />
          <Input
            type="number" step="0.001" min="0"
            value={li.quantity}
            onChange={(e) => update(idx, "quantity", e.target.value)}
            placeholder="Qty"
            className="text-sm"
          />
          <Input
            type="number" step="0.01" min="0"
            value={li.unitPrice}
            onChange={(e) => update(idx, "unitPrice", e.target.value)}
            placeholder="Unit $"
            className="text-sm"
          />
          <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground"
            onClick={() => remove(idx)}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={add} className="w-full text-xs">
        + Add line item
      </Button>
      {items.length > 0 && (
        <div className="text-right text-sm font-medium text-muted-foreground">
          Subtotal: {formatCurrency(items.reduce((s, li) => s + li.quantity * li.unitPrice, 0))}
        </div>
      )}
    </div>
  );
}

// ─── Bill Detail ──────────────────────────────────────────────────────────────
function BillDetail({
  bill, onStatusChange, onPaymentClick,
}: { bill: Bill; onStatusChange: (id: string, s: BillStatus) => void; onPaymentClick: () => void }) {
  const cfg = STATUS_CONFIG[bill.status];
  const Icon = cfg.icon;
  const overdueDays = daysOverdue(bill.dueDate);
  const isOverdue = overdueDays > 0 && bill.status !== "Paid" && bill.status !== "Voided";

  return (
    <div className="space-y-4 text-sm">
      {/* Status & overdue warning */}
      <div className="flex items-center gap-3 flex-wrap">
        <Badge variant={cfg.variant} className="gap-1.5">
          <Icon className="h-3.5 w-3.5" />{bill.status}
        </Badge>
        {isOverdue && (
          <span className="flex items-center gap-1 text-xs text-red-600 font-medium">
            <AlertTriangle className="h-3.5 w-3.5" />
            {overdueDays} day{overdueDays !== 1 ? "s" : ""} overdue
          </span>
        )}
      </div>

      {/* Header grid */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-3">
        <div><p className="text-muted-foreground text-xs">Bill Number</p><p className="font-medium font-mono">{bill.billNumber}</p></div>
        <div><p className="text-muted-foreground text-xs">Vendor Ref #</p><p className="font-medium">{bill.referenceNumber ?? "—"}</p></div>
        <div><p className="text-muted-foreground text-xs">Vendor</p><p className="font-medium">{bill.vendorName}</p></div>
        <div><p className="text-muted-foreground text-xs">Category</p><p className="font-medium">{bill.category}</p></div>
        <div><p className="text-muted-foreground text-xs">Issue Date</p><p>{formatDate(bill.issueDate)}</p></div>
        <div><p className="text-muted-foreground text-xs">Due Date</p><p className={cn(isOverdue && "text-red-600 font-medium")}>{formatDate(bill.dueDate)}</p></div>
        {bill.jobTitle && <div className="col-span-2"><p className="text-muted-foreground text-xs">Job</p><p className="font-medium">{bill.jobTitle}</p></div>}
      </div>

      {/* Line items */}
      {bill.lineItems.length > 0 && (
        <div>
          <p className="text-muted-foreground text-xs mb-2">Line Items</p>
          <div className="rounded border overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-muted/40">
                <tr>
                  <th className="text-left p-2">Description</th>
                  <th className="text-right p-2 w-14">Qty</th>
                  <th className="text-right p-2 w-20">Unit $</th>
                  <th className="text-right p-2 w-20">Total</th>
                </tr>
              </thead>
              <tbody>
                {bill.lineItems.map((li) => (
                  <tr key={li.id} className="border-t">
                    <td className="p-2">{li.description}</td>
                    <td className="p-2 text-right">{li.quantity}</td>
                    <td className="p-2 text-right">{formatCurrency(li.unitPrice)}</td>
                    <td className="p-2 text-right font-medium">{formatCurrency(li.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Totals */}
      <div className="rounded border p-3 bg-muted/30 space-y-1.5">
        <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatCurrency(bill.subtotal)}</span></div>
        {bill.taxRate > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Tax ({(bill.taxRate * 100).toFixed(1)}%)</span><span>{formatCurrency(bill.taxAmount)}</span></div>}
        <Separator />
        <div className="flex justify-between font-semibold"><span>Total</span><span>{formatCurrency(bill.total)}</span></div>
        <div className="flex justify-between text-emerald-600"><span>Paid</span><span>{formatCurrency(bill.amountPaid)}</span></div>
        <div className="flex justify-between font-bold text-base"><span>Balance Due</span><span className={cn(bill.amountDue > 0 && "text-red-600")}>{formatCurrency(bill.amountDue)}</span></div>
      </div>

      {/* Payment history */}
      {bill.payments.length > 0 && (
        <div>
          <p className="text-muted-foreground text-xs mb-2">Payment History</p>
          <div className="space-y-2">
            {bill.payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded border px-3 py-2 text-xs">
                <span className="text-muted-foreground">{formatDate(p.paymentDate)}</span>
                <span>{p.method}{p.reference ? ` · ${p.reference}` : ""}</span>
                <span className="font-semibold text-emerald-600">{formatCurrency(p.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {bill.notes && <p className="text-muted-foreground italic">{bill.notes}</p>}

      {/* Actions */}
      {bill.status !== "Paid" && bill.status !== "Voided" && (
        <div className="flex flex-wrap gap-2 pt-2">
          {bill.status === "Draft" && (
            <Button size="sm" variant="outline" onClick={() => onStatusChange(bill.id, "Approved")}>
              Approve Bill
            </Button>
          )}
          {bill.status === "Approved" && (
            <Button size="sm" variant="outline" onClick={() => onStatusChange(bill.id, "Scheduled")}>
              Schedule Payment
            </Button>
          )}
          {bill.amountDue > 0 && bill.status !== "Draft" && (
            <Button size="sm" className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={onPaymentClick}>
              <DollarSign className="h-3.5 w-3.5" /> Record Payment
            </Button>
          )}
          <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive ml-auto"
            onClick={() => onStatusChange(bill.id, "Voided")}>
            Void
          </Button>
        </div>
      )}
    </div>
  );
}

// ─── Record Payment Form ──────────────────────────────────────────────────────
function PaymentForm({
  bill, onSubmit, onCancel, isLoading,
}: { bill: Bill; onSubmit: (v: PaymentFormValues) => void; onCancel: () => void; isLoading: boolean }) {
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      paymentDate: new Date().toISOString().split("T")[0],
      amount: bill.amountDue,
      method: "ACH",
    },
  });
  const method = watch("method");
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="rounded border p-3 bg-muted/30 text-sm flex justify-between">
        <span className="text-muted-foreground">Balance Due</span>
        <span className="font-bold text-red-600">{formatCurrency(bill.amountDue)}</span>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>Payment Date *</Label>
          <Input {...register("paymentDate")} type="date" />
          {errors.paymentDate && <p className="text-xs text-destructive">{errors.paymentDate.message}</p>}
        </div>
        <div className="space-y-1">
          <Label>Amount *</Label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
            <Input {...register("amount")} type="number" step="0.01" className="pl-7" />
          </div>
          {errors.amount && <p className="text-xs text-destructive">{errors.amount.message}</p>}
        </div>
        <div className="space-y-1">
          <Label>Method *</Label>
          <Select value={method} onValueChange={(v) => setValue("method", v as PaymentMethod)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {PAYMENT_METHODS.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>Reference # (optional)</Label>
          <Input {...register("reference")} placeholder="Check # / ACH ref / Wire ID" />
        </div>
      </div>
      <div className="space-y-1">
        <Label>Notes</Label>
        <Textarea {...register("notes")} rows={2} />
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={isLoading} className="bg-emerald-600 hover:bg-emerald-700 text-white">
          {isLoading ? "Saving..." : "Record Payment"}
        </Button>
      </div>
    </form>
  );
}

// ─── Create Bill Form ─────────────────────────────────────────────────────────
function BillForm({
  vendors, jobs, onSubmit, onCancel, isLoading,
}: {
  vendors: Vendor[];
  jobs: { id: string; title: string }[];
  onSubmit: (values: BillFormValues, lineItems: Omit<BillLineItem, "id" | "total">[]) => void;
  onCancel: () => void;
  isLoading: boolean;
}) {
  const [lineItems, setLineItems] = useState<Omit<BillLineItem, "id" | "total">[]>([
    { description: "", quantity: 1, unitPrice: 0 },
  ]);

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<BillFormValues>({
    resolver: zodResolver(billSchema),
    defaultValues: {
      category: "Materials",
      issueDate: new Date().toISOString().split("T")[0],
      taxRate: 0,
    },
  });

  const vendorId = watch("vendorId");
  const category = watch("category");
  const jobId = watch("jobId");

  // Auto-set due date when vendor changes
  function handleVendorChange(id: string) {
    setValue("vendorId", id);
    const vendor = vendors.find((v) => v.id === id);
    if (vendor) {
      const due = new Date();
      due.setDate(due.getDate() + vendor.paymentTerms);
      setValue("dueDate", due.toISOString().split("T")[0]);
      setValue("category", vendor.category);
    }
  }

  return (
    <form onSubmit={handleSubmit((v) => onSubmit(v, lineItems))} className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        {/* Vendor */}
        <div className="space-y-1 col-span-2 sm:col-span-1">
          <Label>Vendor *</Label>
          <Select value={vendorId ?? ""} onValueChange={handleVendorChange}>
            <SelectTrigger><SelectValue placeholder="Select vendor" /></SelectTrigger>
            <SelectContent>
              {vendors.map((v) => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}
            </SelectContent>
          </Select>
          {errors.vendorId && <p className="text-xs text-destructive">{errors.vendorId.message}</p>}
        </div>

        {/* Category */}
        <div className="space-y-1">
          <Label>Category *</Label>
          <Select value={category} onValueChange={(v) => setValue("category", v as VendorCategory)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Ref number */}
        <div className="space-y-1">
          <Label>Vendor Invoice # (optional)</Label>
          <Input {...register("referenceNumber")} placeholder="Vendor's invoice number" />
        </div>

        {/* Job */}
        <div className="space-y-1">
          <Label>Job (optional)</Label>
          <Select value={jobId ?? ""} onValueChange={(v) => setValue("jobId", v || undefined)}>
            <SelectTrigger><SelectValue placeholder="Link to job" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="">— None —</SelectItem>
              {jobs.map((j) => <SelectItem key={j.id} value={j.id}>{j.title}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Issue date */}
        <div className="space-y-1">
          <Label>Issue Date *</Label>
          <Input {...register("issueDate")} type="date" />
          {errors.issueDate && <p className="text-xs text-destructive">{errors.issueDate.message}</p>}
        </div>

        {/* Due date */}
        <div className="space-y-1">
          <Label>Due Date *</Label>
          <Input {...register("dueDate")} type="date" />
          {errors.dueDate && <p className="text-xs text-destructive">{errors.dueDate.message}</p>}
        </div>

        {/* Tax rate */}
        <div className="space-y-1">
          <Label>Tax Rate</Label>
          <div className="relative">
            <Input {...register("taxRate")} type="number" step="0.001" min="0" max="1" className="pr-7" placeholder="0.085" />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
          </div>
        </div>
      </div>

      {/* Line items */}
      <div className="space-y-2">
        <Label>Line Items</Label>
        <div className="grid grid-cols-[1fr_80px_100px_28px] gap-2 text-xs text-muted-foreground px-1">
          <span>Description</span><span>Qty</span><span>Unit Price</span><span />
        </div>
        <LineItemEditor items={lineItems} onChange={setLineItems} />
      </div>

      {/* Notes */}
      <div className="space-y-1">
        <Label>Notes</Label>
        <Textarea {...register("notes")} rows={2} placeholder="Internal notes..." />
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={isLoading}>{isLoading ? "Saving..." : "Create Bill"}</Button>
      </div>
    </form>
  );
}

// ─── Vendor Form ──────────────────────────────────────────────────────────────
function VendorForm({
  onSubmit, onCancel, isLoading,
}: { onSubmit: (v: VendorFormValues) => void; onCancel: () => void; isLoading: boolean }) {
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<VendorFormValues>({
    resolver: zodResolver(vendorSchema),
    defaultValues: { category: "Other", paymentTerms: 30 },
  });
  const category = watch("category");
  const paymentTerms = watch("paymentTerms");

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1 col-span-2">
          <Label>Vendor Name *</Label>
          <Input {...register("name")} placeholder="Company name" />
          {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
        </div>
        <div className="space-y-1">
          <Label>Email</Label>
          <Input {...register("email")} type="email" placeholder="billing@vendor.com" />
        </div>
        <div className="space-y-1">
          <Label>Phone</Label>
          <Input {...register("phone")} placeholder="(555) 000-0000" />
        </div>
        <div className="space-y-1">
          <Label>Category *</Label>
          <Select value={category} onValueChange={(v) => setValue("category", v as VendorCategory)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>Payment Terms (Net days)</Label>
          <Select value={String(paymentTerms)} onValueChange={(v) => setValue("paymentTerms", Number(v))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {PAYMENT_TERMS.map((t) => <SelectItem key={t} value={String(t)}>Net {t}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>Tax ID / EIN</Label>
          <Input {...register("taxId")} placeholder="XX-XXXXXXX" />
        </div>
        <div className="space-y-1 col-span-2">
          <Label>Address</Label>
          <Input {...register("address")} placeholder="Street, City, State" />
        </div>
      </div>
      <div className="space-y-1">
        <Label>Notes</Label>
        <Textarea {...register("notes")} rows={2} />
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={isLoading}>{isLoading ? "Saving..." : "Add Vendor"}</Button>
      </div>
    </form>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export function AccountsPayablePage() {
  const { data: bills = [], isLoading } = useBills();
  const { data: vendors = [] } = useVendors();
  const { data: jobs = [] } = useJobs();

  const createBill = useCreateBill();
  const updateStatus = useUpdateBillStatus();
  const deleteBill = useDeleteBill();
  const recordPayment = useRecordPayment();
  const createVendor = useCreateVendor();

  const [statusFilter, setStatusFilter] = useState<BillStatus | "All">("All");
  const [selected, setSelected] = useState<Bill | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [vendorOpen, setVendorOpen] = useState(false);

  // ─── Computed ──────────────────────────────────────────────────────────────
  const unpaidBills = useMemo(
    () => bills.filter((b) => b.status !== "Paid" && b.status !== "Voided" && b.status !== "Draft"),
    [bills]
  );

  const aging = useMemo(() => {
    const buckets = { "current": 0, "1-30": 0, "31-60": 0, "61-90": 0, "90+": 0 } as Record<string, number>;
    const counts = { "current": 0, "1-30": 0, "31-60": 0, "61-90": 0, "90+": 0 } as Record<string, number>;
    for (const b of unpaidBills) {
      const key = agingBucket(b);
      buckets[key] += b.amountDue;
      counts[key]++;
    }
    return { buckets, counts };
  }, [unpaidBills]);

  const totalApDue = unpaidBills.reduce((s, b) => s + b.amountDue, 0);

  const filtered = useMemo(
    () => statusFilter === "All" ? bills : bills.filter((b) => b.status === statusFilter),
    [bills, statusFilter]
  );

  // ─── Handlers ─────────────────────────────────────────────────────────────
  async function handleCreateBill(values: BillFormValues, lineItems: Omit<BillLineItem, "id" | "total">[]) {
    const vendor = vendors.find((v) => v.id === values.vendorId);
    if (!vendor) return;
    await createBill.mutateAsync({
      vendorId: values.vendorId,
      vendorName: vendor.name,
      jobId: values.jobId || undefined,
      category: values.category,
      referenceNumber: values.referenceNumber || undefined,
      issueDate: values.issueDate,
      dueDate: values.dueDate,
      taxRate: values.taxRate,
      notes: values.notes || undefined,
      lineItems: lineItems.filter((li) => li.description.trim()),
    });
    toast.success("Bill created");
    setCreateOpen(false);
  }

  async function handleStatusChange(id: string, status: BillStatus) {
    await updateStatus.mutateAsync({ id, status });
    toast.success(`Bill marked ${status}`);
    if (selected?.id === id) setDetailOpen(false);
  }

  async function handlePayment(values: PaymentFormValues) {
    if (!selected) return;
    await recordPayment.mutateAsync({
      billId: selected.id,
      paymentDate: values.paymentDate,
      amount: values.amount,
      method: values.method,
      reference: values.reference || undefined,
      notes: values.notes || undefined,
    });
    toast.success(`Payment of ${formatCurrency(values.amount)} recorded`);
    setPaymentOpen(false);
    setDetailOpen(false);
  }

  async function handleDelete(id: string) {
    await deleteBill.mutateAsync(id);
    toast.success("Bill deleted");
    setDetailOpen(false);
  }

  async function handleCreateVendor(values: VendorFormValues) {
    await createVendor.mutateAsync({
      name: values.name,
      email: values.email || undefined,
      phone: values.phone || undefined,
      address: values.address || undefined,
      paymentTerms: values.paymentTerms,
      category: values.category,
      taxId: values.taxId || undefined,
      notes: values.notes || undefined,
      isActive: true,
    });
    toast.success(`Vendor "${values.name}" added`);
    setVendorOpen(false);
  }

  // ─── Table columns ─────────────────────────────────────────────────────────
  const columns: ColumnDef<Bill, any>[] = [
    {
      accessorKey: "billNumber",
      header: "Bill #",
      cell: ({ getValue }) => <span className="font-mono text-sm font-medium">{getValue()}</span>,
    },
    { accessorKey: "vendorName", header: "Vendor" },
    { accessorKey: "category", header: "Category" },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ getValue }) => {
        const s: BillStatus = getValue();
        const cfg = STATUS_CONFIG[s];
        const Icon = cfg.icon;
        return <Badge variant={cfg.variant} className="gap-1"><Icon className="h-3 w-3" />{s}</Badge>;
      },
    },
    {
      accessorKey: "total",
      header: "Total",
      cell: ({ getValue }) => <span className="font-medium">{formatCurrency(getValue())}</span>,
    },
    {
      accessorKey: "amountDue",
      header: "Balance Due",
      cell: ({ getValue, row }) => {
        const v = getValue();
        const status: BillStatus = row.original.status;
        if (status === "Paid" || status === "Voided" || v === 0) {
          return <span className="text-muted-foreground text-sm">—</span>;
        }
        return <span className={cn("font-semibold", status === "Overdue" ? "text-red-600" : "text-foreground")}>{formatCurrency(v)}</span>;
      },
    },
    {
      accessorKey: "dueDate",
      header: "Due Date",
      cell: ({ getValue, row }) => {
        const d: string = getValue();
        const overdue = daysOverdue(d) > 0 && row.original.status !== "Paid" && row.original.status !== "Voided";
        return (
          <span className={cn("text-sm", overdue && "text-red-600 font-medium")}>
            {overdue && <AlertTriangle className="h-3.5 w-3.5 inline mr-1" />}
            {formatDate(d)}
          </span>
        );
      },
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => {
        const b = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onClick={() => { setSelected(b); setDetailOpen(true); }}>
                <Eye className="h-4 w-4 mr-2" /> View Details
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {b.status === "Draft" && (
                <DropdownMenuItem onClick={() => handleStatusChange(b.id, "Approved")}>
                  Approve
                </DropdownMenuItem>
              )}
              {b.status === "Approved" && (
                <DropdownMenuItem onClick={() => handleStatusChange(b.id, "Scheduled")}>
                  Schedule Payment
                </DropdownMenuItem>
              )}
              {b.amountDue > 0 && b.status !== "Draft" && b.status !== "Voided" && (
                <DropdownMenuItem onClick={() => { setSelected(b); setPaymentOpen(true); }}>
                  <DollarSign className="h-4 w-4 mr-2" /> Record Payment
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => handleDelete(b.id)}
              >
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Accounts Payable</h1>
          <p className="text-muted-foreground text-sm">Manage vendor bills, payments, and AP aging</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setVendorOpen(true)} className="gap-2">
            <Building2 className="h-4 w-4" /> Add Vendor
          </Button>
          <Button onClick={() => setCreateOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" /> New Bill
          </Button>
        </div>
      </div>

      {/* AP Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-lg border bg-card p-4 col-span-2 sm:col-span-1 lg:col-span-2 flex flex-col justify-between">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Total AP Due</p>
          <p className="text-2xl font-bold mt-2">{formatCurrency(totalApDue)}</p>
          <p className="text-xs text-muted-foreground mt-1">{unpaidBills.length} open bills</p>
        </div>
        <AgingCard label="Current"    amount={aging.buckets["current"]} count={aging.counts["current"]} accent="bg-card" />
        <AgingCard label="1-30 Days"  amount={aging.buckets["1-30"]}   count={aging.counts["1-30"]}   accent="bg-amber-50 border-amber-200" />
        <AgingCard label="31-60 Days" amount={aging.buckets["31-60"]}  count={aging.counts["31-60"]}  accent="bg-orange-50 border-orange-200" />
        <AgingCard label="60+ Days"   amount={aging.buckets["61-90"] + aging.buckets["90+"]}
          count={aging.counts["61-90"] + aging.counts["90+"]}          accent="bg-red-50 border-red-200" />
      </div>

      {/* Bills table */}
      <Card>
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-base">
            Bills — {filtered.length} record{filtered.length !== 1 ? "s" : ""}
          </CardTitle>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            Total: <span className="font-semibold text-foreground">{formatCurrency(filtered.reduce((s, b) => s + b.total, 0))}</span>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as BillStatus | "All")} className="mb-4">
            <TabsList className="flex-wrap h-auto">
              <TabsTrigger value="All">All</TabsTrigger>
              <TabsTrigger value="Draft">Draft</TabsTrigger>
              <TabsTrigger value="Approved">Approved</TabsTrigger>
              <TabsTrigger value="Scheduled">Scheduled</TabsTrigger>
              <TabsTrigger value="Partial">Partial</TabsTrigger>
              <TabsTrigger value="Overdue">Overdue</TabsTrigger>
              <TabsTrigger value="Paid">Paid</TabsTrigger>
              <TabsTrigger value="Voided">Voided</TabsTrigger>
            </TabsList>
          </Tabs>

          {isLoading ? (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">Loading bills...</div>
          ) : (
            <DataTable
              columns={columns}
              data={filtered}
              filterColumn="vendorName"
              filterPlaceholder="Search by vendor..."
            />
          )}
        </CardContent>
      </Card>

      {/* Vendor list summary */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Vendors ({vendors.length})</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {vendors.slice(0, 9).map((v) => {
              const vendorBills = bills.filter((b) => b.vendorId === v.id && b.status !== "Paid" && b.status !== "Voided");
              const owed = vendorBills.reduce((s, b) => s + b.amountDue, 0);
              return (
                <div key={v.id} className="rounded border p-3 flex items-center gap-3 hover:bg-accent transition-colors">
                  <div className="h-9 w-9 rounded-full bg-slate-200 flex items-center justify-center shrink-0">
                    <Building2 className="h-4 w-4 text-slate-600" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{v.name}</p>
                    <p className="text-xs text-muted-foreground">{v.category} · Net {v.paymentTerms}</p>
                  </div>
                  {owed > 0 && (
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold text-red-600">{formatCurrency(owed)}</p>
                      <p className="text-xs text-muted-foreground">owed</p>
                    </div>
                  )}
                  {owed === 0 && <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Detail dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-amber-500" />
              {selected?.billNumber} — {selected?.vendorName}
            </DialogTitle>
          </DialogHeader>
          {selected && (
            <BillDetail
              bill={selected}
              onStatusChange={handleStatusChange}
              onPaymentClick={() => setPaymentOpen(true)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Record payment dialog */}
      <Dialog open={paymentOpen} onOpenChange={setPaymentOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Record Payment — {selected?.billNumber}</DialogTitle>
          </DialogHeader>
          {selected && (
            <PaymentForm
              bill={selected}
              onSubmit={handlePayment}
              onCancel={() => setPaymentOpen(false)}
              isLoading={recordPayment.isPending}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Create bill dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Vendor Bill</DialogTitle>
          </DialogHeader>
          <BillForm
            vendors={vendors}
            jobs={jobs.map((j) => ({ id: j.id, title: j.title }))}
            onSubmit={handleCreateBill}
            onCancel={() => setCreateOpen(false)}
            isLoading={createBill.isPending}
          />
        </DialogContent>
      </Dialog>

      {/* Add vendor dialog */}
      <Dialog open={vendorOpen} onOpenChange={setVendorOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Vendor</DialogTitle>
          </DialogHeader>
          <VendorForm
            onSubmit={handleCreateVendor}
            onCancel={() => setVendorOpen(false)}
            isLoading={createVendor.isPending}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
