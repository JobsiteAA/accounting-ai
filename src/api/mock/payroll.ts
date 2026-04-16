import type { PayrollEntry, PayrollStatus } from "@/types";
import { mockContractors } from "./contractors";
import { mockJobs } from "./jobs";

const statuses: PayrollStatus[] = ["Pending", "Processed", "Paid"];
const periods = [
  "2025-W01", "2025-W02", "2025-W03", "2025-W04",
  "2025-W05", "2025-W06", "2025-W07", "2025-W08",
];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export const mockPayroll: PayrollEntry[] = Array.from({ length: 40 }, (_, i) => {
  const contractor = mockContractors[i % mockContractors.length];
  const job = mockJobs[i % mockJobs.length];
  const hours = Math.round((Math.random() * 30 + 10) * 10) / 10;
  const gross = Math.round(hours * contractor.hourlyRate * 100) / 100;
  const taxRate = 0.25;
  const withheld = Math.round(gross * taxRate * 100) / 100;
  const status = randomItem(statuses);
  return {
    id: `pay_${String(i + 1).padStart(3, "0")}`,
    contractorId: contractor.id,
    contractorName: contractor.name,
    period: randomItem(periods),
    hoursWorked: hours,
    hourlyRate: contractor.hourlyRate,
    grossPay: gross,
    taxWithheld: withheld,
    netPay: Math.round((gross - withheld) * 100) / 100,
    status,
    jobId: job.id,
    jobTitle: job.title,
    processedDate: status !== "Pending" ? new Date().toISOString().split("T")[0] : undefined,
  };
});

export const mockMonthlyFinancials = [
  { month: "Jul", revenue: 182000, expenses: 124000, profit: 58000 },
  { month: "Aug", revenue: 215000, expenses: 138000, profit: 77000 },
  { month: "Sep", revenue: 198000, expenses: 142000, profit: 56000 },
  { month: "Oct", revenue: 234000, expenses: 151000, profit: 83000 },
  { month: "Nov", revenue: 189000, expenses: 128000, profit: 61000 },
  { month: "Dec", revenue: 167000, expenses: 118000, profit: 49000 },
  { month: "Jan", revenue: 241000, expenses: 158000, profit: 83000 },
  { month: "Feb", revenue: 278000, expenses: 172000, profit: 106000 },
  { month: "Mar", revenue: 312000, expenses: 189000, profit: 123000 },
  { month: "Apr", revenue: 295000, expenses: 181000, profit: 114000 },
];

export const mockCashFlow = mockMonthlyFinancials.map((m, i) => ({
  date: m.month,
  inflow: m.revenue,
  outflow: m.expenses,
  balance: mockMonthlyFinancials.slice(0, i + 1).reduce((s, x) => s + x.profit, 0),
}));
