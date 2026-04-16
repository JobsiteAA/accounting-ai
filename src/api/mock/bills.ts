import type { Bill, BillStatus, BillLineItem, BillPayment, PaymentMethod, VendorCategory } from "@/types";
import { mockVendors } from "./vendors";
import { mockJobs } from "./jobs";

const statuses: BillStatus[] = ["Draft", "Approved", "Scheduled", "Partial", "Paid", "Overdue"];
const methods: PaymentMethod[] = ["Check", "ACH", "Wire"];

const lineItemPool = [
  { description: "Structural Steel Beams (W8x31)", unitPrice: 1850 },
  { description: "Conduit & Wire Bundle", unitPrice: 420 },
  { description: "Concrete Mix — 10 yard load", unitPrice: 1200 },
  { description: "Equipment Rental — Scissor Lift", unitPrice: 480 },
  { description: "Safety Harnesses & PPE", unitPrice: 85 },
  { description: "Generator Rental — 7kW", unitPrice: 320 },
  { description: "Rebar #4 (20ft sticks, 100 count)", unitPrice: 980 },
  { description: "Electrical Panel 200A", unitPrice: 650 },
  { description: "Pipe Fitting Kit — 2in", unitPrice: 210 },
  { description: "Labor — Specialty Subcontract", unitPrice: 125 },
  { description: "Lumber — LVL Beam 3.5x11.25x20", unitPrice: 340 },
  { description: "Roofing Material — TPO Membrane", unitPrice: 2100 },
];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomBetween(min: number, max: number): number {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100;
}

function addDays(base: string, days: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

function generateLineItems(count: number): BillLineItem[] {
  return Array.from({ length: count }, (_, i) => {
    const pool = randomItem(lineItemPool);
    const qty = Math.round((Math.random() * 10 + 1) * 10) / 10;
    const unitPrice = randomBetween(pool.unitPrice * 0.8, pool.unitPrice * 1.2);
    return {
      id: `bli_${Date.now()}_${i}`,
      description: pool.description,
      quantity: qty,
      unitPrice,
      total: Math.round(qty * unitPrice * 100) / 100,
    };
  });
}

const billDefs: Array<{
  vendorIdx: number; jobIdx?: number; status: BillStatus;
  category: VendorCategory; ref?: string; issueDaysAgo: number;
  termDays: number; notes?: string; amountPaidPct?: number;
}> = [
  { vendorIdx: 0, jobIdx: 0, status: "Paid",      category: "Materials",     ref: "ACME-2025-8821", issueDaysAgo: 75, termDays: 30, notes: "Conduit, wire and fittings Phase 1", amountPaidPct: 1 },
  { vendorIdx: 1, jobIdx: 1, status: "Approved",  category: "Materials",     ref: "AES-105432",     issueDaysAgo: 50, termDays: 30 },
  { vendorIdx: 2, jobIdx: 2, status: "Overdue",   category: "Equipment",     ref: "PEQ-20250115",   issueDaysAgo: 75, termDays: 30, notes: "Scissor lift — 3 weeks" },
  { vendorIdx: 3, jobIdx: 3, status: "Partial",   category: "Subcontractor", ref: "PCI-3310",       issueDaysAgo: 40, termDays: 15, notes: "Foundation pour — progress payment", amountPaidPct: 0.3 },
  { vendorIdx: 4,            status: "Draft",      category: "Materials",     issueDaysAgo: 10,      termDays: 30, notes: "PPE restock order" },
  { vendorIdx: 5, jobIdx: 4, status: "Scheduled", category: "Equipment",     ref: "CWR-7721",       issueDaysAgo: 25, termDays: 30, notes: "Generator and compressor — 4 week rental" },
  { vendorIdx: 6, jobIdx: 5, status: "Approved",  category: "Materials",     ref: "SP-2025-441",    issueDaysAgo: 20, termDays: 45, notes: "Structural steel beams and connections" },
  { vendorIdx: 7,            status: "Paid",       category: "Insurance",     ref: "WI-2025-Q1",     issueDaysAgo: 90, termDays: 30, notes: "Q1 2025 general liability premium", amountPaidPct: 1 },
  { vendorIdx: 8, jobIdx: 6, status: "Approved",  category: "Subcontractor", ref: "CSD-1102",       issueDaysAgo: 15, termDays: 30 },
  { vendorIdx: 9,            status: "Paid",       category: "Utilities",     ref: "SEU-MAR25",      issueDaysAgo: 45, termDays: 30, notes: "March 2025 site utilities", amountPaidPct: 1 },
  { vendorIdx: 0, jobIdx: 7, status: "Overdue",   category: "Materials",     ref: "ACME-2025-9012", issueDaysAgo: 65, termDays: 30 },
  { vendorIdx: 2, jobIdx: 8, status: "Draft",      category: "Equipment",     issueDaysAgo: 5,       termDays: 60 },
  { vendorIdx: 1, jobIdx: 9, status: "Paid",       category: "Materials",     ref: "AES-106001",     issueDaysAgo: 55, termDays: 30, amountPaidPct: 1 },
  { vendorIdx: 3, jobIdx: 0, status: "Approved",  category: "Subcontractor", ref: "PCI-3411",       issueDaysAgo: 10, termDays: 15 },
  { vendorIdx: 6, jobIdx: 1, status: "Partial",   category: "Materials",     ref: "SP-2025-502",    issueDaysAgo: 30, termDays: 45, amountPaidPct: 0.5 },
];

const today = new Date().toISOString().split("T")[0];

export const mockBills: Bill[] = billDefs.map((def, i) => {
  const vendor = mockVendors[def.vendorIdx % mockVendors.length];
  const job = def.jobIdx !== undefined ? mockJobs[def.jobIdx % mockJobs.length] : undefined;
  const lineItems = generateLineItems(Math.floor(Math.random() * 4) + 2);
  const subtotal = lineItems.reduce((s, li) => s + li.total, 0);
  const taxRate = def.category === "Materials" ? 0.085 : 0;
  const taxAmount = Math.round(subtotal * taxRate * 100) / 100;
  const total = Math.round((subtotal + taxAmount) * 100) / 100;
  const amountPaid = def.amountPaidPct
    ? Math.round(total * def.amountPaidPct * 100) / 100
    : 0;

  const issueDate = addDays(today, -def.issueDaysAgo);
  const dueDate = addDays(issueDate, def.termDays);

  const payments: BillPayment[] = amountPaid > 0
    ? [{
        id: `pay_${String(i + 1).padStart(3, "0")}`,
        billId: `bil_${String(i + 1).padStart(3, "0")}`,
        paymentDate: addDays(issueDate, Math.floor(def.termDays * 0.6)),
        amount: amountPaid,
        method: randomItem(methods),
        reference: `REF-${String(10000 + i)}`,
        createdAt: new Date().toISOString(),
      }]
    : [];

  return {
    id: `bil_${String(i + 1).padStart(3, "0")}`,
    billNumber: `BIL-2025-${String(i + 1).padStart(4, "0")}`,
    vendorId: vendor.id,
    vendorName: vendor.name,
    jobId: job?.id,
    jobTitle: job?.title,
    status: def.status,
    category: def.category,
    referenceNumber: def.ref,
    issueDate,
    dueDate,
    lineItems,
    subtotal: Math.round(subtotal * 100) / 100,
    taxRate,
    taxAmount,
    total,
    amountPaid,
    amountDue: Math.round((total - amountPaid) * 100) / 100,
    notes: def.notes,
    payments,
    createdAt: new Date(issueDate).toISOString(),
    updatedAt: new Date().toISOString(),
  };
});
