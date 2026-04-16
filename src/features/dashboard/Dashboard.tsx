import { Briefcase, DollarSign, FileText, Users, Plus, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from "recharts";
import { StatCard } from "@/components/shared/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useDashboardKPIs, useMonthlyFinancials } from "@/api/hooks/usePayroll";
import { useJobs } from "@/api/hooks/useJobs";
import { formatCurrency, formatRelativeTime } from "@/lib/formatters";

const QUICK_ACTIONS = [
  { label: "New Job", to: "/jobs", icon: Plus, color: "text-amber-600" },
  { label: "Create Invoice", to: "/invoicing", icon: FileText, color: "text-blue-600" },
  { label: "Run Payroll", to: "/payroll", icon: DollarSign, color: "text-green-600" },
  { label: "Add Contractor", to: "/contractors", icon: Users, color: "text-purple-600" },
];

export function Dashboard() {
  const { data: kpis, isLoading: kpiLoading } = useDashboardKPIs();
  const { data: financials, isLoading: finLoading } = useMonthlyFinancials();
  const { data: jobs } = useJobs();

  const recentJobs = jobs?.slice(0, 5) ?? [];

  return (
    <div className="space-y-6 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Welcome back. Here's what's happening today.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Active Jobs"
          value={kpis?.activeJobs ?? 0}
          change={kpis?.jobsChange}
          icon={Briefcase}
          iconColor="text-amber-600"
          iconBg="bg-amber-50 dark:bg-amber-900/20"
          loading={kpiLoading}
        />
        <StatCard
          title="Revenue MTD"
          value={formatCurrency(kpis?.revenueMTD ?? 0)}
          change={kpis?.revenueChange}
          icon={DollarSign}
          iconColor="text-green-600"
          iconBg="bg-green-50 dark:bg-green-900/20"
          loading={kpiLoading}
        />
        <StatCard
          title="Pending Invoices"
          value={kpis?.pendingInvoices ?? 0}
          change={kpis?.invoicesChange}
          icon={FileText}
          iconColor="text-blue-600"
          iconBg="bg-blue-50 dark:bg-blue-900/20"
          loading={kpiLoading}
        />
        <StatCard
          title="Contractors On Site"
          value={kpis?.contractorsOnSite ?? 0}
          change={kpis?.contractorsChange}
          icon={Users}
          iconColor="text-purple-600"
          iconBg="bg-purple-50 dark:bg-purple-900/20"
          loading={kpiLoading}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Revenue vs Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            {finLoading ? (
              <div className="h-64 flex items-center justify-center">
                <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={financials ?? []} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                  <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  <Legend />
                  <Line type="monotone" dataKey="revenue" stroke="#f59e0b" strokeWidth={2} dot={false} name="Revenue" />
                  <Line type="monotone" dataKey="expenses" stroke="#6366f1" strokeWidth={2} dot={false} name="Expenses" />
                  <Line type="monotone" dataKey="profit" stroke="#10b981" strokeWidth={2} dot={false} name="Profit" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {QUICK_ACTIONS.map(({ label, to, icon: Icon, color }) => (
              <Link key={label} to={to}>
                <Button variant="outline" className="w-full justify-start gap-3">
                  <Icon className={`h-4 w-4 ${color}`} />
                  {label}
                </Button>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Recent Jobs */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Recent Jobs</CardTitle>
          <Link to="/jobs">
            <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground">
              View all <ArrowRight className="h-3 w-3" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          <div className="divide-y">
            {recentJobs.map((job) => (
              <div key={job.id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm">{job.title}</p>
                  <p className="text-xs text-muted-foreground">{job.client} · {job.location}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium">{formatCurrency(job.budget)}</span>
                  <Badge
                    variant={
                      job.status === "Active" ? "success"
                      : job.status === "Completed" ? "info"
                      : job.status === "Invoiced" ? "warning"
                      : "secondary"
                    }
                  >
                    {job.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
