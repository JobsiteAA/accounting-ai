import { useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, AreaChart, Area,
} from "recharts";
import { useMonthlyFinancials, useCashFlow } from "@/api/hooks/usePayroll";
import { ExportButton } from "@/components/shared/ExportButton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCurrency } from "@/lib/formatters";

export function ReportsPage() {
  const { data: financials = [], isLoading: finLoading } = useMonthlyFinancials();
  const { data: cashFlow = [], isLoading: cfLoading } = useCashFlow();

  const totalRevenue = financials.reduce((s, m) => s + m.revenue, 0);
  const totalExpenses = financials.reduce((s, m) => s + m.expenses, 0);
  const totalProfit = financials.reduce((s, m) => s + m.profit, 0);
  const margin = totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100).toFixed(1) : "0";

  const plExportCols = [
    { header: "Month", accessor: "month" },
    { header: "Revenue", accessor: "revenue" },
    { header: "Expenses", accessor: "expenses" },
    { header: "Profit", accessor: "profit" },
  ];

  const cfExportCols = [
    { header: "Date", accessor: "date" },
    { header: "Inflow", accessor: "inflow" },
    { header: "Outflow", accessor: "outflow" },
    { header: "Balance", accessor: "balance" },
  ];

  return (
    <div className="space-y-6 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Financial Reports</h1>
        <p className="text-muted-foreground">Profit & Loss, Cash Flow, and financial summaries</p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card><CardContent className="pt-4 pb-4">
          <p className="text-xs text-muted-foreground uppercase">Total Revenue</p>
          <p className="text-xl font-bold text-green-600 mt-1">{formatCurrency(totalRevenue)}</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4 pb-4">
          <p className="text-xs text-muted-foreground uppercase">Total Expenses</p>
          <p className="text-xl font-bold text-red-500 mt-1">{formatCurrency(totalExpenses)}</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4 pb-4">
          <p className="text-xs text-muted-foreground uppercase">Net Profit</p>
          <p className="text-xl font-bold mt-1">{formatCurrency(totalProfit)}</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4 pb-4">
          <p className="text-xs text-muted-foreground uppercase">Profit Margin</p>
          <p className="text-xl font-bold mt-1">{margin}%</p>
        </CardContent></Card>
      </div>

      <Tabs defaultValue="pl">
        <div className="flex items-center justify-between mb-4">
          <TabsList>
            <TabsTrigger value="pl">P&L Summary</TabsTrigger>
            <TabsTrigger value="cashflow">Cash Flow</TabsTrigger>
          </TabsList>
          <div className="flex gap-2">
            <ExportButton data={financials} columns={plExportCols} filename="pl-report" />
          </div>
        </div>

        <TabsContent value="pl">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Profit & Loss — Monthly</CardTitle>
            </CardHeader>
            <CardContent>
              {finLoading ? (
                <div className="h-72 flex items-center justify-center">
                  <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={financials} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                    <Legend />
                    <Bar dataKey="revenue" fill="#f59e0b" name="Revenue" radius={[2, 2, 0, 0]} />
                    <Bar dataKey="expenses" fill="#6366f1" name="Expenses" radius={[2, 2, 0, 0]} />
                    <Bar dataKey="profit" fill="#10b981" name="Profit" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cashflow">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Cash Flow</CardTitle>
              <ExportButton data={cashFlow} columns={cfExportCols} filename="cashflow-report" />
            </CardHeader>
            <CardContent>
              {cfLoading ? (
                <div className="h-72 flex items-center justify-center">
                  <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={cashFlow} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                    <defs>
                      <linearGradient id="inflowGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="outflowGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                    <Legend />
                    <Area type="monotone" dataKey="inflow" stroke="#10b981" fill="url(#inflowGrad)" name="Inflow" strokeWidth={2} />
                    <Area type="monotone" dataKey="outflow" stroke="#f43f5e" fill="url(#outflowGrad)" name="Outflow" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
