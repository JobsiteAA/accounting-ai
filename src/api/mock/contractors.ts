import type { Contractor, ContractorStatus } from "@/types";

const firstNames = ["James", "Maria", "Robert", "Patricia", "David", "Jennifer", "Michael", "Linda",
  "William", "Barbara", "Carlos", "Angela", "Jose", "Donna", "Thomas", "Michelle"];
const lastNames = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Davis", "Miller",
  "Wilson", "Anderson", "Martinez", "Taylor", "Thomas", "Hernandez", "Moore", "Martin"];
const skillSets = [
  ["Electrical", "Panel Installation", "Conduit Wiring", "OSHA 30"],
  ["Plumbing", "Pipe Fitting", "Backflow Prevention", "Medical Gas"],
  ["HVAC", "Ductwork", "Refrigerant Handling", "BAS Controls"],
  ["Structural Steel", "Welding", "Blueprint Reading", "Rigging"],
  ["Concrete", "Formwork", "Rebar Installation", "Quality Control"],
  ["Roofing", "TPO Systems", "EPDM", "Metal Roofing"],
  ["Drywall", "Framing", "Taping", "Level 5 Finish"],
  ["General Construction", "Project Management", "Safety Officer", "First Aid"],
];
const statuses: ContractorStatus[] = ["Available", "On Site", "Unavailable"];
const locations = ["Los Angeles, CA", "Phoenix, AZ", "Denver, CO", "Seattle, WA", "Austin, TX",
  "Chicago, IL", "Miami, FL", "Portland, OR"];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomDate(start: Date, end: Date): string {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()))
    .toISOString().split("T")[0];
}

export const mockContractors: Contractor[] = Array.from({ length: 30 }, (_, i) => {
  const firstName = randomItem(firstNames);
  const lastName = randomItem(lastNames);
  const skillSet = randomItem(skillSets);
  return {
    id: `ctr_${String(i + 1).padStart(3, "0")}`,
    name: `${firstName} ${lastName}`,
    email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@contractor.com`,
    phone: `(${Math.floor(Math.random() * 900) + 100}) ${Math.floor(Math.random() * 900) + 100}-${Math.floor(Math.random() * 9000) + 1000}`,
    status: randomItem(statuses),
    skills: skillSet.slice(0, 3),
    certifications: skillSet.slice(2),
    hourlyRate: Math.round((Math.random() * 80 + 35) * 100) / 100,
    location: randomItem(locations),
    joinedDate: randomDate(new Date("2020-01-01"), new Date("2024-06-01")),
    totalJobs: Math.floor(Math.random() * 45) + 1,
    rating: Math.round((Math.random() * 1.5 + 3.5) * 10) / 10,
    avatar: undefined,
  };
});
