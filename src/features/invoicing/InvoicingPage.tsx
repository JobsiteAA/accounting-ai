import { useState } from "react";
import { Plus, FileDown, AlertCircle } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useInvoices } from "@/api/hooks/useInvoices";
import { DataTable } from "@/components/shared/DataTable";
import { ExportButton } from "@/components/shared/ExportButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import type { Invoice, InvoiceStatus } from "@/types";
import { formatCurrency, formatCurrencyFull, formatDate } from "@/lib/formatters";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { toast } from "sonner";

const STATUS_VARIANT: Record<InvoiceStatus, any> = {
  Draft: "secondary",
  Sent: "info",
  Paid: "success",
  Overdue: "destructive",
};

export function InvoicingPage() {
  const { data: invoices = [], isLoading } = useInvoices();
  const [selected, setSelected] = useState<Invoice | null>(null);

  // Aging summary
  const aging = {
    draft: invoices.filter((i) => i.status === "Draft").reduce((s, i) => s + i.total, 0),
    sent: invoices.filter((i) => i.status === "Sent").reduce((s, i) => s + i.total, 0),
    paid: invoices.filter((i) => i.status === "Paid").reduce((s, i) => s + i.total, 0),
    overdue: invoices.filter((i) => i.status === "Overdue").reduce((s, i) => s + i.total, 0),
  };

  function exportInvoicePDF(inv: Invoice) {
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.text("INVOICE", 14, 20);
    doc.setFontSize(10);
    doc.text(`Invoice #: ${inv.invoiceNumber}`, 14, 32);
    doc.text(`Date: ${formatDate(inv.issueDate)}`, 14, 38);
    doc.text(`Due: ${formatDate(inv.dueDate)}`, 14, 44);
    doc.text(`Bill To: ${inv.client}`, 14, 50);
    autoTable(doc, {
      head: [["Description", "Qty", "Unit Price", "Total"]],
      body: inv.lineItems.map((li) => [
        li.description,
        li.quantity.toString(),
        formatCurrencyFull(li.unitPrice),
        formatCurrencyFull(li.total),
      ]),
      startY: 60,
      headStyles: { fillColor: [245, 158, 11] },
    });
    const finalY = (doc as any).lastAutoTable.finalY + 10;
    doc.text(`Subtotal: ${formatCurrencyFull(inv.subtotal)}`, 120, finalY);
    doc.text(`Tax (${(inv.taxRate * 100).toFixed(1)}%): ${formatCurrencyFull(inv.taxAmount)}`, 120, finalY + 6);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text(`Total: ${formatCurrencyFull(inv.total)}`, 120, finalY + 14);
    doc.save(`${inv.invoiceNumber}.pdf`);
    toast.success("Invoice PDF exported");
  }

  const columns: ColumnDef<Invoice, any>[] = [
    { accessorKey: "invoiceNumber", header: "Invoice #" },
    { accessorKey: "client", header: "Client" },
    { accessorKey: "jobTitle", header: "Job" },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ getValue }) => <Badge variant={STATUS_VARIANT[getValue() as InvoiceStatus]}>{getValue()}</Badge>,
    },
    {
      accessorKey: "issueDate",
      header: "Issue Date",
      cell: ({ getValue }) => formatDate(getValue()),
    },
    {
      accessorKey: "dueDate",
      header: "Due Date",
      cell: ({ getValue }) => formatDate(getValue()),
    },
    {
      accessorKey: "total",
      header: "Total",
      cell: ({ getValue }) => <span className="font-semibold">{formatCurrencyFull(getValue())}</span>,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={() => setSelected(row.original)}>View</Button>
          <Button variant="ghost" size="sm" onClick={() => exportInvoicePDF(row.original)}>
            <FileDown className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  const exportCols = [
    { header: "Invoice #", accessor: "invoiceNumber" },
    { header: "Client", accessor: "client" },
    { header: "Status", accessor: "status" },
    { header: "Issue Date", accessor: "issueDate" },
    { header: "Due Date", accessor: "dueDate" },
    { header: "Total", accessor: "total" },
  ];

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Invoicing</h1>
          <p className="text-muted-foreground">Manage invoices and billing</p>
        </div>
        <div className="flex gap-2">
          <ExportButton data={invoices} columns={exportCols} filename="invoices" />
          <Button size="sm" className="gap-2"><Plus className="h-4 w-4" /> New Invoice</Button>
        </div>
      </div>

      {/* Aging Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Draft", value: aging.draft, color: "text-muted-foreground" },
          { label: "Sent", value: aging.sent, color: "text-blue-600" },
          { label: "Paid", value: aging.paid, color: "text-green-600" },
          { label: "Overdue", value: aging.overdue, color: "text-red-600", icon: AlertCircle },
        ].map(({ label, value, color, icon: Icon }) => (
          <Card key={label}>
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center gap-2">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">{label}</p>
                {Icon && <Icon className="h-3 w-3 text-red-500" />}
              </div>
              <p className={`text-xl font-bold mt-1 ${color}`}>{formatCurrency(value)}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">All Invoices ({invoices.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
            </div>
          ) : (
            <DataTable data={invoices} columns={columns} filterPlaceholder="Search invoices..." />
          )}
        </CardContent>
      </Card>

      {/* Invoice Detail */}
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selected?.invoiceNumber}</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-muted-foreground">Client</p><p className="font-medium">{selected.client}</p></div>
                <div><p className="text-muted-foreground">Status</p><Badge variant={STATUS_VARIANT[selected.status]}>{selected.status}</Badge></div>
                <div><p className="text-muted-foreground">Issue Date</p><p>{formatDate(selected.issueDate)}</p></div>
                <div><p className="text-muted-foreground">Due Date</p><p>{formatDate(selected.dueDate)}</p></div>
              </div>
              <Separator />
              <div>
                <p className="font-medium mb-3">Line Items</p>
                <table className="w-full text-xs">
                  <thead><tr className="border-b"><th className="text-left pb-2">Description</th><th className="text-right pb-2">Qty</th><th className="text-right pb-2">Unit</th><th className="text-right pb-2">Total</th></tr></thead>
                  <tbody>
                    {selected.lineItems.map((li) => (
                      <tr key={li.id} className="border-b last:border-0">
                        <td className="py-2">{li.description}</td>
                        <td className="text-right">{li.quantity}</td>
                        <td className="text-right">{formatCurrencyFull(li.unitPrice)}</td>
                        <td className="text-right font-medium">{formatCurrencyFull(li.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="space-y-1 text-right">
                <p>Subtotal: {formatCurrencyFull(selected.subtotal)}</p>
                <p>Tax ({(selected.taxRate * 100).toFixed(1)}%): {formatCurrencyFull(selected.taxAmount)}</p>
                <p className="text-base font-bold">Total: {formatCurrencyFull(selected.total)}</p>
              </div>
              <Button className="w-full" onClick={() => exportInvoicePDF(selected)}>
                <FileDown className="h-4 w-4 mr-2" /> Export PDF
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
