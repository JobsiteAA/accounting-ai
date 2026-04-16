import type { Waiver, WaiverType, WaiverStatus } from "@/types";
import { mockJobs } from "./jobs";
import { mockContractors } from "./contractors";
import { mockInvoices } from "./invoices";

const waiverTypes: WaiverType[] = [
  "Conditional Progress",
  "Unconditional Progress",
  "Conditional Final",
  "Unconditional Final",
];

const waiverStatuses: WaiverStatus[] = [
  "Requested",
  "Sent",
  "Signed",
  "Expired",
  "Voided",
];

const clients = [
  "Hartwell Construction",
  "Metro Infrastructure",
  "Pacific Contractors",
  "Apex Solutions",
  "Frontier Group",
  "Skyline Builders",
  "Atlas Development",
];

const addresses = [
  "4200 Commerce Blvd, Los Angeles, CA",
  "8100 Industrial Pkwy, Phoenix, AZ",
  "555 Business Center Dr, Seattle, WA",
  "1200 Bay Vista Rd, Miami, FL",
  "3300 Tech Campus Blvd, Portland, OR",
  "720 Harbor Loop, Chicago, IL",
  "9001 Summit Ave, Denver, CO",
  "2400 Lakeside Dr, Austin, TX",
];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

function randomDate(start: Date, end: Date): string {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()))
    .toISOString()
    .split("T")[0];
}

export const mockWaivers: Waiver[] = Array.from({ length: 20 }, (_, i) => {
  const job = mockJobs[i % mockJobs.length];
  const contractor = mockContractors[i % mockContractors.length];
  const invoice = mockInvoices[i % mockInvoices.length];
  const status = i === 0
    ? "Signed"
    : i === 1 ? "Sent"
    : i === 2 ? "Requested"
    : i === 3 ? "Expired"
    : i === 4 ? "Voided"
    : waiverStatuses[i % waiverStatuses.length];

  const type = waiverTypes[i % waiverTypes.length];
  const requestedDate = randomDate(new Date("2025-01-01"), new Date("2025-03-15"));
  const sentDate = status !== "Requested"
    ? addDays(requestedDate, Math.floor(Math.random() * 5) + 1)
    : undefined;
  const signedDate = status === "Signed"
    ? addDays(sentDate ?? requestedDate, Math.floor(Math.random() * 10) + 3)
    : undefined;
  const expiryDate =
    status === "Voided"
      ? undefined
      : addDays(requestedDate, 180);

  const amount = Math.round((Math.random() * 200000 + 10000) * 100) / 100;

  return {
    id: `wvr_${String(i + 1).padStart(3, "0")}`,
    waiverNumber: `WVR-2025-${String(i + 1).padStart(4, "0")}`,
    type,
    status,
    jobId: job.id,
    jobTitle: job.title,
    invoiceId: i % 5 !== 0 ? invoice.id : undefined,
    invoiceNumber: i % 5 !== 0 ? invoice.invoiceNumber : undefined,
    contractorId: contractor.id,
    contractorName: contractor.name,
    claimantName: contractor.name,
    ownerName: randomItem(clients),
    propertyAddress: randomItem(addresses),
    throughDate: randomDate(new Date("2025-01-01"), new Date("2025-03-31")),
    paymentAmount: amount,
    exceptions: i % 7 === 0 ? "Retention of 10% per contract terms" : undefined,
    requestedDate,
    sentDate,
    signedDate,
    expiryDate,
    documentUrl: status === "Signed" ? `https://example.com/waivers/WVR-2025-${String(i + 1).padStart(4, "0")}.pdf` : undefined,
    notes: i % 4 === 0 ? "Progress payment — phase complete" : undefined,
    createdAt: new Date(requestedDate).toISOString(),
    updatedAt: new Date(signedDate ?? sentDate ?? requestedDate).toISOString(),
  };
});
