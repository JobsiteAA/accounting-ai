import type { ColumnDef } from "@tanstack/react-table";
import { usePayroll } from "@/api/hooks/usePayroll";
import { DataTable } from "@/components/shared/DataTable";
import { ExportButton } from "@/components/shared/ExportButton";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PayrollEntry, PayrollStatus } from "@/types";
import { formatCurrency, formatCurrencyFull } from "@/lib/formatters";

const STATUS_VARIANT: Record<PayrollStatus, any> = {
  Pending: "warning",
  Processed: "info",
  Paid: "success",
};

export function PayrollPage() {
  const { data: payroll = [], isLoading } = usePayroll();

  const totalGross = payroll.reduce((s, p) => s + p.grossPay, 0);
  const totalNet = payroll.reduce((s, p) => s + p.netPay, 0);
  const totalTax = payroll.reduce((s, p) => s + p.taxWithheld, 0);
  const totalHours = payroll.reduce((s, p) => s + p.hoursWorked, 0);

  const columns: ColumnDef<PayrollEntry, any>[] = [
    { accessorKey: "contractorName", header: "Contractor" },
    { accessorKey: "period", header: "Period" },
    { accessorKey: "jobTitle", header: "Job" },
    {
      accessorKey: "hoursWorked",
      header: "Hours",
      cell: ({ getValue }) => `${getValue().toFixed(1)}h`,
    },
    {
      accessorKey: "hourlyRate",
      header: "Rate",
      cell: ({ getValue }) => `${formatCurrency(getValue())}/hr`,
    },
    {
      accessorKey: "grossPay",
      header: "Gross",
      cell: ({ getValue }) => <span className="font-medium">{formatCurrencyFull(getValue())}</span>,
    },
    {
      accessorKey: "taxWithheld",
      header: "Tax (25%)",
      cell: ({ getValue }) => <span className="text-red-500">{formatCurrencyFull(getValue())}</span>,
    },
    {
      accessorKey: "netPay",
      header: "Net Pay",
      cell: ({ getValue }) => <span className="font-bold text-green-600">{formatCurrencyFull(getValue())}</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ getValue }) => <Badge variant={STATUS_VARIANT[getValue() as PayrollStatus]}>{getValue()}</Badge>,
    },
  ];

  const exportCols = [
    { header: "Contractor", accessor: "contractorName" },
    { header: "Period", accessor: "period" },
    { header: "Job", accessor: "jobTitle" },
    { header: "Hours", accessor: "hoursWorked" },
    { header: "Hourly Rate", accessor: "hourlyRate" },
    { header: "Gross Pay", accessor: "grossPay" },
    { header: "Tax Withheld", accessor: "taxWithheld" },
    { header: "Net Pay", accessor: "netPay" },
    { header: "Status", accessor: "status" },
  ];

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Payroll</h1>
          <p className="text-muted-foreground">Contractor payments and tax calculations</p>
        </div>
        <ExportButton data={payroll} columns={exportCols} filename="payroll-export" formats={["xlsx", "pdf", "csv"]} />
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card><CardContent className="pt-4 pb-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Total Hours</p>
          <p className="text-xl font-bold mt-1">{totalHours.toFixed(0)}h</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4 pb-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Gross Pay</p>
          <p className="text-xl font-bold mt-1">{formatCurrency(totalGross)}</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4 pb-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Tax Withheld</p>
          <p className="text-xl font-bold mt-1 text-red-500">{formatCurrency(totalTax)}</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4 pb-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Net Pay</p>
          <p className="text-xl font-bold mt-1 text-green-600">{formatCurrency(totalNet)}</p>
        </CardContent></Card>
      </div>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Payroll Runs ({payroll.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
            </div>
          ) : (
            <DataTable data={payroll} columns={columns} filterPlaceholder="Search contractor or job..." />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
