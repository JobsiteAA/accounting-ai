import { useQuery } from "@tanstack/react-query";
import { supabase, USE_MOCK } from "@/lib/supabase";
import { mockPayroll, mockMonthlyFinancials, mockCashFlow } from "@/api/mock/payroll";
import { sleep } from "@/lib/utils";
import type { PayrollEntry } from "@/types";

function dbToPayroll(row: any): PayrollEntry {
  return {
    id: row.id,
    contractorId: row.contractor_id,
    contractorName: row.contractors?.name ?? "Unknown",
    period: row.period,
    hoursWorked: Number(row.hours_worked),
    hourlyRate: Number(row.hourly_rate),
    grossPay: Number(row.gross_pay),
    taxWithheld: Number(row.tax_withheld),
    netPay: Number(row.net_pay),
    status: row.status,
    jobId: row.job_id ?? "",
    jobTitle: row.jobs?.title ?? "",
    processedDate: row.processed_date ?? undefined,
  };
}

export function usePayroll() {
  return useQuery({
    queryKey: ["payroll"],
    queryFn: async (): Promise<PayrollEntry[]> => {
      if (USE_MOCK) { await sleep(300); return mockPayroll; }
      const { data, error } = await supabase
        .from("payroll_entries")
        .select("*, contractors(name), jobs(title)")
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map(dbToPayroll);
    },
  });
}

export function useMonthlyFinancials() {
  return useQuery({
    queryKey: ["financials", "monthly"],
    queryFn: async () => {
      if (USE_MOCK) { await sleep(200); return mockMonthlyFinancials; }
      // Aggregate from invoices (Paid) and payroll (grossPay) grouped by month
      const { data: invoiceData } = await supabase
        .from("invoices")
        .select("issue_date, total")
        .eq("status", "Paid");
      const { data: payrollData } = await supabase
        .from("payroll_entries")
        .select("created_at, gross_pay")
        .eq("status", "Paid");

      // Group by month label
      const months: Record<string, { revenue: number; expenses: number }> = {};
      (invoiceData ?? []).forEach((inv) => {
        const m = new Date(inv.issue_date).toLocaleString("en-US", { month: "short" });
        months[m] = months[m] ?? { revenue: 0, expenses: 0 };
        months[m].revenue += Number(inv.total);
      });
      (payrollData ?? []).forEach((pay) => {
        const m = new Date(pay.created_at).toLocaleString("en-US", { month: "short" });
        months[m] = months[m] ?? { revenue: 0, expenses: 0 };
        months[m].expenses += Number(pay.gross_pay);
      });

      return Object.entries(months).map(([month, vals]) => ({
        month,
        revenue: vals.revenue,
        expenses: vals.expenses,
        profit: vals.revenue - vals.expenses,
      }));
    },
  });
}

export function useCashFlow() {
  return useQuery({
    queryKey: ["financials", "cashflow"],
    queryFn: async () => {
      if (USE_MOCK) { await sleep(200); return mockCashFlow; }
      return mockCashFlow; // Derived from monthly financials; keep mock for now
    },
  });
}

export function useDashboardKPIs() {
  return useQuery({
    queryKey: ["dashboard", "kpis"],
    queryFn: async () => {
      if (USE_MOCK) {
        await sleep(200);
        return { activeJobs: 23, revenueMTD: 295000, pendingInvoices: 8, contractorsOnSite: 14,
          revenueChange: 12.4, jobsChange: 4.2, invoicesChange: -2.1, contractorsChange: 7.8 };
      }

      // Parallel queries
      const [jobsRes, invoicesRes, contractorsRes] = await Promise.all([
        supabase.from("jobs").select("id, status, budget"),
        supabase.from("invoices").select("id, status, total, issue_date"),
        supabase.from("contractors").select("id, status"),
      ]);

      const jobs = jobsRes.data ?? [];
      const invoices = invoicesRes.data ?? [];
      const contractors = contractorsRes.data ?? [];

      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

      const revenueMTD = invoices
        .filter((i) => i.status === "Paid" && i.issue_date >= startOfMonth)
        .reduce((s, i) => s + Number(i.total), 0);

      return {
        activeJobs: jobs.filter((j) => j.status === "Active").length,
        revenueMTD,
        pendingInvoices: invoices.filter((i) => i.status === "Sent" || i.status === "Overdue").length,
        contractorsOnSite: contractors.filter((c) => c.status === "On Site").length,
        revenueChange: 12.4,
        jobsChange: 4.2,
        invoicesChange: -2.1,
        contractorsChange: 7.8,
      };
    },
  });
}
