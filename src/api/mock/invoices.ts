import type { Invoice, InvoiceStatus, InvoiceLineItem } from "@/types";
import { mockJobs } from "./jobs";

const statuses: InvoiceStatus[] = ["Draft", "Sent", "Paid", "Overdue"];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomDate(start: Date, end: Date): string {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()))
    .toISOString().split("T")[0];
}

const lineItemDescriptions = [
  "Labor - Journeyman Electrician", "Labor - Project Manager", "Materials - Conduit & Fittings",
  "Materials - Wire & Cable", "Equipment Rental - Scissor Lift", "Equipment Rental - Generator",
  "Safety Equipment", "Travel & Lodging", "Permit Fees", "Inspection Fees",
  "Subcontractor - Concrete Work", "Subcontractor - Painting", "Disposal & Cleanup",
  "Engineering Review", "Project Management Fee",
];

function generateLineItems(): InvoiceLineItem[] {
  const count = Math.floor(Math.random() * 5) + 2;
  let items: InvoiceLineItem[] = [];
  for (let i = 0; i < count; i++) {
    const qty = Math.round((Math.random() * 40 + 1) * 10) / 10;
    const unitPrice = Math.round((Math.random() * 500 + 50) * 100) / 100;
    items.push({
      id: `li_${i + 1}`,
      description: randomItem(lineItemDescriptions),
      quantity: qty,
      unitPrice,
      total: Math.round(qty * unitPrice * 100) / 100,
    });
  }
  return items;
}

export const mockInvoices: Invoice[] = Array.from({ length: 30 }, (_, i) => {
  const job = mockJobs[i % mockJobs.length];
  const lineItems = generateLineItems();
  const subtotal = lineItems.reduce((s, li) => s + li.total, 0);
  const taxRate = 0.085;
  const taxAmount = Math.round(subtotal * taxRate * 100) / 100;
  const issueDate = randomDate(new Date("2024-06-01"), new Date("2025-03-01"));
  const dueDate = randomDate(new Date("2025-02-01"), new Date("2025-06-30"));
  return {
    id: `inv_${String(i + 1).padStart(3, "0")}`,
    invoiceNumber: `INV-2025-${String(i + 1001).padStart(4, "0")}`,
    jobId: job.id,
    jobTitle: job.title,
    client: job.client,
    status: randomItem(statuses),
    issueDate,
    dueDate,
    lineItems,
    subtotal: Math.round(subtotal * 100) / 100,
    taxRate,
    taxAmount,
    total: Math.round((subtotal + taxAmount) * 100) / 100,
    notes: i % 4 === 0 ? "Net 30 payment terms. Please reference invoice number on payment." : undefined,
  };
});
