import { useState, useMemo } from "react";
import {
  Plus, FileCheck, AlertTriangle, Clock, CheckCircle2,
  XCircle, Send, Download, Upload, Eye, MoreHorizontal, CalendarDays,
} from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  useWaivers, useCreateWaiver, useUpdateWaiver,
  useUpdateWaiverStatus, useDeleteWaiver,
} from "@/api/hooks/useWaivers";
import { useJobs } from "@/api/hooks/useJobs";
import { useContractors } from "@/api/hooks/useContractors";
import { useInvoices } from "@/api/hooks/useInvoices";
import { useUpload } from "@/hooks/useStorage";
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
import type { Waiver, WaiverStatus, WaiverType } from "@/types";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// ─── Constants ────────────────────────────────────────────────────────────────
const WAIVER_TYPES: WaiverType[] = [
  "Conditional Progress",
  "Unconditional Progress",
  "Conditional Final",
  "Unconditional Final",
];

const STATUS_CONFIG: Record<WaiverStatus, { label: string; variant: any; icon: React.ElementType }> = {
  Requested: { label: "Requested", variant: "secondary", icon: Clock },
  Sent: { label: "Sent", variant: "info", icon: Send },
  Signed: { label: "Signed", variant: "success", icon: CheckCircle2 },
  Expired: { label: "Expired", variant: "destructive", icon: XCircle },
  Voided: { label: "Voided", variant: "outline", icon: XCircle },
};

// ─── Form schema ──────────────────────────────────────────────────────────────
const waiverSchema = z.object({
  type: z.enum(["Conditional Progress", "Unconditional Progress", "Conditional Final", "Unconditional Final"]),
  claimantName: z.string().min(1, "Claimant name is required"),
  ownerName: z.string().min(1, "Owner name is required"),
  propertyAddress: z.string().optional(),
  throughDate: z.string().min(1, "Through date is required"),
  paymentAmount: z.coerce.number().positive("Must be a positive amount"),
  contractorId: z.string().min(1, "Contractor is required"),
  jobId: z.string().optional(),
  invoiceId: z.string().optional(),
  expiryDate: z.string().optional(),
  exceptions: z.string().optional(),
  notes: z.string().optional(),
});

type WaiverFormValues = z.infer<typeof waiverSchema>;

// ─── Helpers ──────────────────────────────────────────────────────────────────
function daysUntil(dateStr?: string): number | null {
  if (!dateStr) return null;
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function isExpiringSoon(dateStr?: string): boolean {
  const d = daysUntil(dateStr);
  return d !== null && d >= 0 && d <= 30;
}

// ─── Pipeline card ────────────────────────────────────────────────────────────
function PipelineCard({
  status, count, amount, active, onClick,
}: {
  status: WaiverStatus; count: number; amount: number;
  active: boolean; onClick: () => void;
}) {
  const cfg = STATUS_CONFIG[status];
  const Icon = cfg.icon;
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col gap-1 rounded-lg border p-4 text-left transition-all w-full",
        active
          ? "border-amber-500 bg-amber-500/10 ring-1 ring-amber-500"
          : "border-border bg-card hover:bg-accent"
      )}
    >
      <div className="flex items-center justify-between">
        <Icon className={cn("h-4 w-4", active ? "text-amber-500" : "text-muted-foreground")} />
        <span className="text-xl font-bold">{count}</span>
      </div>
      <p className="text-sm font-medium">{cfg.label}</p>
      <p className="text-xs text-muted-foreground">{formatCurrency(amount)}</p>
    </button>
  );
}

// ─── Detail panel ─────────────────────────────────────────────────────────────
function WaiverDetail({ waiver, onStatusChange }: {
  waiver: Waiver;
  onStatusChange: (id: string, status: WaiverStatus, date?: string) => void;
}) {
  const today = new Date().toISOString().split("T")[0];
  const expiryDays = daysUntil(waiver.expiryDate);
  const cfg = STATUS_CONFIG[waiver.status];
  const Icon = cfg.icon;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <Badge variant={cfg.variant} className="gap-1.5">
          <Icon className="h-3.5 w-3.5" />
          {waiver.status}
        </Badge>
        {isExpiringSoon(waiver.expiryDate) && (
          <span className="flex items-center gap-1 text-xs text-amber-600 font-medium">
            <AlertTriangle className="h-3.5 w-3.5" />
            Expires in {expiryDays} day{expiryDays !== 1 ? "s" : ""}
          </span>
        )}
        {waiver.expiryDate && expiryDays !== null && expiryDays < 0 && (
          <span className="flex items-center gap-1 text-xs text-red-600 font-medium">
            <XCircle className="h-3.5 w-3.5" />
            Expired {Math.abs(expiryDays)} days ago
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
        <div><p className="text-muted-foreground text-xs">Waiver Number</p><p className="font-medium">{waiver.waiverNumber}</p></div>
        <div><p className="text-muted-foreground text-xs">Type</p><p className="font-medium">{waiver.type}</p></div>
        <div><p className="text-muted-foreground text-xs">Claimant</p><p className="font-medium">{waiver.claimantName}</p></div>
        <div><p className="text-muted-foreground text-xs">Owner / Client</p><p className="font-medium">{waiver.ownerName}</p></div>
        {waiver.propertyAddress && (
          <div className="col-span-2"><p className="text-muted-foreground text-xs">Property Address</p><p className="font-medium">{waiver.propertyAddress}</p></div>
        )}
        <div><p className="text-muted-foreground text-xs">Through Date</p><p className="font-medium">{formatDate(waiver.throughDate)}</p></div>
        <div><p className="text-muted-foreground text-xs">Payment Amount</p><p className="font-bold text-base text-emerald-600">{formatCurrency(waiver.paymentAmount)}</p></div>
        {waiver.jobTitle && <div><p className="text-muted-foreground text-xs">Job</p><p className="font-medium">{waiver.jobTitle}</p></div>}
        {waiver.invoiceNumber && <div><p className="text-muted-foreground text-xs">Invoice</p><p className="font-medium">{waiver.invoiceNumber}</p></div>}
      </div>

      <Separator />

      <div className="grid grid-cols-3 gap-3 text-sm">
        <div><p className="text-muted-foreground text-xs">Requested</p><p>{formatDate(waiver.requestedDate)}</p></div>
        <div><p className="text-muted-foreground text-xs">Sent</p><p>{waiver.sentDate ? formatDate(waiver.sentDate) : "—"}</p></div>
        <div><p className="text-muted-foreground text-xs">Signed</p><p>{waiver.signedDate ? formatDate(waiver.signedDate) : "—"}</p></div>
        <div><p className="text-muted-foreground text-xs">Expires</p><p>{waiver.expiryDate ? formatDate(waiver.expiryDate) : "No expiry"}</p></div>
      </div>

      {waiver.exceptions && (
        <div>
          <p className="text-muted-foreground text-xs mb-1">Exceptions / Claims Not Waived</p>
          <p className="text-sm border rounded p-2 bg-amber-50 text-amber-800">{waiver.exceptions}</p>
        </div>
      )}

      {waiver.notes && (
        <div>
          <p className="text-muted-foreground text-xs mb-1">Notes</p>
          <p className="text-sm text-muted-foreground">{waiver.notes}</p>
        </div>
      )}

      {waiver.documentUrl && (
        <div className="flex items-center gap-2 rounded border p-3 bg-muted/40">
          <FileCheck className="h-4 w-4 text-emerald-600" />
          <span className="text-sm flex-1 truncate">Signed waiver document</span>
          <a href={waiver.documentUrl} target="_blank" rel="noreferrer">
            <Button size="sm" variant="outline" className="gap-1">
              <Download className="h-3.5 w-3.5" /> Download
            </Button>
          </a>
        </div>
      )}

      {waiver.status !== "Signed" && waiver.status !== "Voided" && waiver.status !== "Expired" && (
        <div className="flex flex-wrap gap-2 pt-2">
          {waiver.status === "Requested" && (
            <Button size="sm" variant="outline" className="gap-1.5"
              onClick={() => onStatusChange(waiver.id, "Sent", today)}>
              <Send className="h-3.5 w-3.5" /> Mark Sent
            </Button>
          )}
          {(waiver.status === "Sent" || waiver.status === "Requested") && (
            <Button size="sm" className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={() => onStatusChange(waiver.id, "Signed", today)}>
              <CheckCircle2 className="h-3.5 w-3.5" /> Mark Signed
            </Button>
          )}
          <Button size="sm" variant="ghost" className="gap-1.5 text-destructive hover:text-destructive"
            onClick={() => onStatusChange(waiver.id, "Voided")}>
            <XCircle className="h-3.5 w-3.5" /> Void Waiver
          </Button>
        </div>
      )}
    </div>
  );
}

// ─── Create / Edit form ───────────────────────────────────────────────────────
function WaiverForm({
  defaultValues, contractors, jobs, invoices, onSubmit, onCancel, isLoading,
}: {
  defaultValues?: Partial<WaiverFormValues>;
  contractors: { id: string; name: string }[];
  jobs: { id: string; title: string }[];
  invoices: { id: string; invoiceNumber: string }[];
  onSubmit: (values: WaiverFormValues) => void;
  onCancel: () => void;
  isLoading: boolean;
}) {
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<WaiverFormValues>({
    resolver: zodResolver(waiverSchema),
    defaultValues: {
      type: "Conditional Progress",
      throughDate: new Date().toISOString().split("T")[0],
      paymentAmount: 0,
      ...defaultValues,
    },
  });

  const typeValue = watch("type");
  const contractorIdValue = watch("contractorId");
  const jobIdValue = watch("jobId");
  const invoiceIdValue = watch("invoiceId");

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        {/* Type */}
        <div className="space-y-1">
          <Label>Waiver Type *</Label>
          <Select value={typeValue} onValueChange={(v) => setValue("type", v as WaiverType)}>
            <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
            <SelectContent>
              {WAIVER_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
          {errors.type && <p className="text-xs text-destructive">{errors.type.message}</p>}
        </div>

        {/* Contractor */}
        <div className="space-y-1">
          <Label>Contractor *</Label>
          <Select value={contractorIdValue} onValueChange={(v) => setValue("contractorId", v)}>
            <SelectTrigger><SelectValue placeholder="Select contractor" /></SelectTrigger>
            <SelectContent>
              {contractors.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
          {errors.contractorId && <p className="text-xs text-destructive">{errors.contractorId.message}</p>}
        </div>

        {/* Claimant */}
        <div className="space-y-1">
          <Label>Claimant Name *</Label>
          <Input {...register("claimantName")} placeholder="Contractor / claimant name" />
          {errors.claimantName && <p className="text-xs text-destructive">{errors.claimantName.message}</p>}
        </div>

        {/* Owner */}
        <div className="space-y-1">
          <Label>Owner / Client *</Label>
          <Input {...register("ownerName")} placeholder="Property owner or client" />
          {errors.ownerName && <p className="text-xs text-destructive">{errors.ownerName.message}</p>}
        </div>

        {/* Payment Amount */}
        <div className="space-y-1">
          <Label>Payment Amount *</Label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
            <Input {...register("paymentAmount")} type="number" step="0.01" className="pl-7" placeholder="0.00" />
          </div>
          {errors.paymentAmount && <p className="text-xs text-destructive">{errors.paymentAmount.message}</p>}
        </div>

        {/* Through Date */}
        <div className="space-y-1">
          <Label>Work Through Date *</Label>
          <Input {...register("throughDate")} type="date" />
          {errors.throughDate && <p className="text-xs text-destructive">{errors.throughDate.message}</p>}
        </div>

        {/* Job */}
        <div className="space-y-1">
          <Label>Job (optional)</Label>
          <Select value={jobIdValue ?? ""} onValueChange={(v) => setValue("jobId", v || undefined)}>
            <SelectTrigger><SelectValue placeholder="Link to job" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="">— None —</SelectItem>
              {jobs.map((j) => <SelectItem key={j.id} value={j.id}>{j.title}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Invoice */}
        <div className="space-y-1">
          <Label>Invoice (optional)</Label>
          <Select value={invoiceIdValue ?? ""} onValueChange={(v) => setValue("invoiceId", v || undefined)}>
            <SelectTrigger><SelectValue placeholder="Link to invoice" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="">— None —</SelectItem>
              {invoices.map((i) => <SelectItem key={i.id} value={i.id}>{i.invoiceNumber}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Expiry */}
        <div className="space-y-1">
          <Label>Expiry Date (optional)</Label>
          <Input {...register("expiryDate")} type="date" />
        </div>
      </div>

      {/* Address */}
      <div className="space-y-1">
        <Label>Property Address</Label>
        <Input {...register("propertyAddress")} placeholder="Job site / property address" />
      </div>

      {/* Exceptions */}
      <div className="space-y-1">
        <Label>Exceptions (claims NOT waived)</Label>
        <Textarea {...register("exceptions")} rows={2} placeholder="List any claims or amounts not being waived..." />
      </div>

      {/* Notes */}
      <div className="space-y-1">
        <Label>Notes</Label>
        <Textarea {...register("notes")} rows={2} placeholder="Additional notes..." />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Saving..." : "Save Waiver"}
        </Button>
      </div>
    </form>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export function WaiversPage() {
  const { data: waivers = [], isLoading } = useWaivers();
  const { data: jobs = [] } = useJobs();
  const { data: contractors = [] } = useContractors();
  const { data: invoices = [] } = useInvoices();

  const createWaiver = useCreateWaiver();
  const updateWaiver = useUpdateWaiver();
  const updateStatus = useUpdateWaiverStatus();
  const deleteWaiver = useDeleteWaiver();
  const { upload, uploading } = useUpload("contracts");

  const [statusFilter, setStatusFilter] = useState<WaiverStatus | "All">("All");
  const [selected, setSelected] = useState<Waiver | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Waiver | null>(null);

  // Pipeline counts
  const pipeline = useMemo(() => {
    const statuses: WaiverStatus[] = ["Requested", "Sent", "Signed", "Expired", "Voided"];
    return statuses.map((s) => {
      const rows = waivers.filter((w) => w.status === s);
      return { status: s, count: rows.length, amount: rows.reduce((acc, w) => acc + w.paymentAmount, 0) };
    });
  }, [waivers]);

  // Expiring soon
  const expiringSoon = useMemo(
    () => waivers.filter((w) => w.status !== "Signed" && w.status !== "Voided" && isExpiringSoon(w.expiryDate)),
    [waivers]
  );

  // Filtered rows
  const filtered = useMemo(
    () => statusFilter === "All" ? waivers : waivers.filter((w) => w.status === statusFilter),
    [waivers, statusFilter]
  );

  const totalAmount = filtered.reduce((s, w) => s + w.paymentAmount, 0);

  async function handleCreate(values: WaiverFormValues) {
    await createWaiver.mutateAsync({
      ...values,
      status: "Requested",
      requestedDate: new Date().toISOString().split("T")[0],
      jobId: values.jobId || undefined,
      invoiceId: values.invoiceId || undefined,
    });
    toast.success("Waiver created");
    setCreateOpen(false);
  }

  async function handleEdit(values: WaiverFormValues) {
    if (!editTarget) return;
    await updateWaiver.mutateAsync({
      id: editTarget.id,
      ...values,
      jobId: values.jobId || undefined,
      invoiceId: values.invoiceId || undefined,
    });
    toast.success("Waiver updated");
    setEditTarget(null);
  }

  async function handleStatusChange(id: string, status: WaiverStatus, date?: string) {
    await updateStatus.mutateAsync({ id, status, date });
    toast.success(`Waiver marked ${status}`);
    if (selected?.id === id) setDetailOpen(false);
  }

  async function handleDelete(id: string) {
    await deleteWaiver.mutateAsync(id);
    toast.success("Waiver deleted");
    setDetailOpen(false);
  }

  async function handleDocumentUpload(waiver: Waiver, file: File) {
    const url = await upload(file);
    if (!url) return;
    await updateWaiver.mutateAsync({ id: waiver.id, documentUrl: url });
    toast.success("Document uploaded");
  }

  // ─── Columns ────────────────────────────────────────────────────────────────
  const columns: ColumnDef<Waiver, any>[] = [
    {
      accessorKey: "waiverNumber",
      header: "Waiver #",
      cell: ({ getValue }) => <span className="font-mono text-sm font-medium">{getValue()}</span>,
    },
    {
      accessorKey: "type",
      header: "Type",
      cell: ({ getValue }) => {
        const t: WaiverType = getValue();
        return <span className="text-sm">{t.replace("Conditional ", "Cond. ").replace("Unconditional ", "Uncond. ")}</span>;
      },
    },
    { accessorKey: "claimantName", header: "Claimant" },
    { accessorKey: "ownerName", header: "Owner / Client" },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ getValue }) => {
        const s: WaiverStatus = getValue();
        const cfg = STATUS_CONFIG[s];
        const Icon = cfg.icon;
        return (
          <Badge variant={cfg.variant} className="gap-1">
            <Icon className="h-3 w-3" />{s}
          </Badge>
        );
      },
    },
    {
      accessorKey: "paymentAmount",
      header: "Amount",
      cell: ({ getValue }) => <span className="font-medium">{formatCurrency(getValue())}</span>,
    },
    {
      accessorKey: "throughDate",
      header: "Through",
      cell: ({ getValue }) => <span className="text-sm text-muted-foreground">{formatDate(getValue())}</span>,
    },
    {
      accessorKey: "expiryDate",
      header: "Expires",
      cell: ({ getValue, row }) => {
        const d = getValue();
        if (!d) return <span className="text-muted-foreground text-sm">—</span>;
        const soon = isExpiringSoon(d) && row.original.status !== "Signed" && row.original.status !== "Voided";
        return (
          <span className={cn("text-sm flex items-center gap-1", soon && "text-amber-600 font-medium")}>
            {soon && <AlertTriangle className="h-3.5 w-3.5" />}
            {formatDate(d)}
          </span>
        );
      },
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => {
        const w = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem onClick={() => { setSelected(w); setDetailOpen(true); }}>
                <Eye className="h-4 w-4 mr-2" /> View Details
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setEditTarget(w)}>Edit</DropdownMenuItem>
              <DropdownMenuSeparator />
              {w.status === "Requested" && (
                <DropdownMenuItem onClick={() => handleStatusChange(w.id, "Sent", new Date().toISOString().split("T")[0])}>
                  <Send className="h-4 w-4 mr-2" /> Mark Sent
                </DropdownMenuItem>
              )}
              {(w.status === "Sent" || w.status === "Requested") && (
                <DropdownMenuItem onClick={() => handleStatusChange(w.id, "Signed", new Date().toISOString().split("T")[0])}>
                  <CheckCircle2 className="h-4 w-4 mr-2" /> Mark Signed
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => handleDelete(w.id)}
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
          <h1 className="text-2xl font-bold tracking-tight">Lien Waivers</h1>
          <p className="text-muted-foreground text-sm">Track lien waivers tied to invoicing and AR</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" /> New Waiver
        </Button>
      </div>

      {/* Expiry warning banner */}
      {expiringSoon.length > 0 && (
        <div className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-amber-800">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <p className="text-sm font-medium">
            {expiringSoon.length} waiver{expiringSoon.length !== 1 ? "s" : ""} expiring within 30 days:{" "}
            <span className="font-normal">{expiringSoon.map((w) => w.waiverNumber).join(", ")}</span>
          </p>
        </div>
      )}

      {/* Pipeline cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {pipeline.map((p) => (
          <PipelineCard
            key={p.status}
            status={p.status}
            count={p.count}
            amount={p.amount}
            active={statusFilter === p.status}
            onClick={() => setStatusFilter(statusFilter === p.status ? "All" : p.status)}
          />
        ))}
      </div>

      {/* Table card */}
      <Card>
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-base">
            {statusFilter === "All" ? "All Waivers" : statusFilter} — {filtered.length} waiver{filtered.length !== 1 ? "s" : ""}
          </CardTitle>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <CalendarDays className="h-4 w-4" />
            Total: <span className="font-semibold text-foreground">{formatCurrency(totalAmount)}</span>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as WaiverStatus | "All")} className="mb-4">
            <TabsList>
              <TabsTrigger value="All">All</TabsTrigger>
              <TabsTrigger value="Requested">Requested</TabsTrigger>
              <TabsTrigger value="Sent">Sent</TabsTrigger>
              <TabsTrigger value="Signed">Signed</TabsTrigger>
              <TabsTrigger value="Expired">Expired</TabsTrigger>
              <TabsTrigger value="Voided">Voided</TabsTrigger>
            </TabsList>
          </Tabs>

          {isLoading ? (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">Loading waivers...</div>
          ) : (
            <DataTable
              columns={columns}
              data={filtered}
              filterColumn="claimantName"
              filterPlaceholder="Search by claimant..."
            />
          )}
        </CardContent>
      </Card>

      {/* Detail dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileCheck className="h-5 w-5 text-amber-500" />
              {selected?.waiverNumber} — {selected?.type}
            </DialogTitle>
          </DialogHeader>
          {selected && (
            <>
              <WaiverDetail waiver={selected} onStatusChange={handleStatusChange} />
              {selected.status !== "Voided" && (
                <div className="pt-2 border-t">
                  <p className="text-xs text-muted-foreground mb-2">Upload signed document</p>
                  <label className="cursor-pointer">
                    <Button asChild variant="outline" size="sm" disabled={uploading} className="gap-1.5">
                      <span>
                        <Upload className="h-3.5 w-3.5" />
                        {uploading ? "Uploading..." : "Upload PDF"}
                      </span>
                    </Button>
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file && selected) await handleDocumentUpload(selected, file);
                      }}
                    />
                  </label>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Create dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Lien Waiver</DialogTitle>
          </DialogHeader>
          <WaiverForm
            contractors={contractors.map((c) => ({ id: c.id, name: c.name }))}
            jobs={jobs.map((j) => ({ id: j.id, title: j.title }))}
            invoices={invoices.map((i) => ({ id: i.id, invoiceNumber: i.invoiceNumber }))}
            onSubmit={handleCreate}
            onCancel={() => setCreateOpen(false)}
            isLoading={createWaiver.isPending}
          />
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editTarget} onOpenChange={(open) => { if (!open) setEditTarget(null); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Waiver — {editTarget?.waiverNumber}</DialogTitle>
          </DialogHeader>
          {editTarget && (
            <WaiverForm
              defaultValues={{
                type: editTarget.type,
                claimantName: editTarget.claimantName,
                ownerName: editTarget.ownerName,
                propertyAddress: editTarget.propertyAddress,
                throughDate: editTarget.throughDate,
                paymentAmount: editTarget.paymentAmount,
                contractorId: editTarget.contractorId,
                jobId: editTarget.jobId,
                invoiceId: editTarget.invoiceId,
                expiryDate: editTarget.expiryDate,
                exceptions: editTarget.exceptions,
                notes: editTarget.notes,
              }}
              contractors={contractors.map((c) => ({ id: c.id, name: c.name }))}
              jobs={jobs.map((j) => ({ id: j.id, title: j.title }))}
              invoices={invoices.map((i) => ({ id: i.id, invoiceNumber: i.invoiceNumber }))}
              onSubmit={handleEdit}
              onCancel={() => setEditTarget(null)}
              isLoading={updateWaiver.isPending}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
