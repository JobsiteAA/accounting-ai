import type { Job, JobStatus } from "@/types";

const statuses: JobStatus[] = ["Draft", "Active", "Completed", "Invoiced"];
const clients = [
  "Hartwell Construction", "Metro Infrastructure", "Skyline Builders", "Pacific Contractors",
  "Atlas Development", "Summit Projects", "Frontier Group", "Apex Solutions",
  "Crestview Corp", "Ridgeline Partners",
];
const locations = [
  "Los Angeles, CA", "Phoenix, AZ", "Denver, CO", "Seattle, WA", "Austin, TX",
  "Chicago, IL", "Miami, FL", "Portland, OR", "Nashville, TN", "Atlanta, GA",
];
const jobTitles = [
  "Commercial Electrical Rewire", "HVAC System Installation", "Foundation Repair",
  "Roof Replacement", "Plumbing Overhaul", "Fire Suppression Install", "Elevator Modernization",
  "Parking Structure Repair", "Data Center Fit-Out", "Office Renovation",
  "Warehouse Expansion", "Bridge Inspection", "Pipeline Maintenance", "Solar Panel Array",
  "Security System Upgrade", "Loading Dock Construction", "Boiler Replacement",
  "Structural Steel Erection", "Concrete Restoration", "Facade Restoration",
];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomDate(start: Date, end: Date): string {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()))
    .toISOString()
    .split("T")[0];
}

function randomBetween(min: number, max: number): number {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100;
}

export const mockJobs: Job[] = Array.from({ length: 50 }, (_, i) => {
  const budget = randomBetween(15000, 450000);
  const status = randomItem(statuses);
  const spentPct = status === "Draft" ? 0 : status === "Active" ? randomBetween(0.2, 0.8) : randomBetween(0.85, 1.05);
  const start = randomDate(new Date("2024-01-01"), new Date("2025-03-01"));
  const end = randomDate(new Date("2025-02-01"), new Date("2025-12-31"));
  return {
    id: `job_${String(i + 1).padStart(3, "0")}`,
    title: `${randomItem(jobTitles)} #${i + 1}`,
    client: randomItem(clients),
    location: randomItem(locations),
    status,
    startDate: start,
    endDate: end,
    budget,
    spent: Math.round(budget * spentPct),
    contractorIds: [`ctr_${String(Math.floor(Math.random() * 30) + 1).padStart(3, "0")}`],
    description: `Full scope ${randomItem(jobTitles).toLowerCase()} project for ${randomItem(clients)}.`,
    createdAt: randomDate(new Date("2024-01-01"), new Date("2025-01-01")),
    updatedAt: new Date().toISOString(),
  };
});
