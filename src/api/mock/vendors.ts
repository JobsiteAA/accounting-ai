import type { Vendor, VendorCategory } from "@/types";

const categories: VendorCategory[] = [
  "Materials", "Labor", "Equipment", "Subcontractor", "Overhead", "Utilities", "Insurance", "Other",
];

const vendorData: Array<Omit<Vendor, "createdAt" | "updatedAt">> = [
  { id: "ven_001", name: "Acme Supply Co.",       email: "billing@acmesupply.com",    phone: "(213) 555-0101", address: "1200 Industrial Way, Los Angeles, CA", paymentTerms: 30, category: "Materials",     taxId: "82-1234567", notes: undefined,                    isActive: true },
  { id: "ven_002", name: "Atlas Electric Supply",  email: "ap@atlaselectric.com",      phone: "(602) 555-0202", address: "450 Commerce Park, Phoenix, AZ",      paymentTerms: 30, category: "Materials",     taxId: "83-2345678", notes: undefined,                    isActive: true },
  { id: "ven_003", name: "Premier Equipment LLC",  email: "invoices@premierequip.com", phone: "(303) 555-0303", address: "8800 Machinery Blvd, Denver, CO",     paymentTerms: 60, category: "Equipment",     taxId: "84-3456789", notes: "Requires COI on file",       isActive: true },
  { id: "ven_004", name: "Pacific Concrete Inc.",  email: "billing@pacoconcrete.com",  phone: "(206) 555-0404", address: "2200 Harbor Rd, Seattle, WA",         paymentTerms: 15, category: "Subcontractor", taxId: "85-4567890", notes: undefined,                    isActive: true },
  { id: "ven_005", name: "National Safety Gear",   email: "orders@natsafety.com",      phone: "(512) 555-0505", address: "900 Safety Dr, Austin, TX",           paymentTerms: 30, category: "Materials",     taxId: "86-5678901", notes: undefined,                    isActive: true },
  { id: "ven_006", name: "Citywide Rentals",       email: "billing@citywiderent.com",  phone: "(312) 555-0606", address: "333 Equipment Ave, Chicago, IL",      paymentTerms: 30, category: "Equipment",     taxId: "87-6789012", notes: undefined,                    isActive: true },
  { id: "ven_007", name: "SteelPro Fabricators",   email: "ap@steelpro.com",           phone: "(305) 555-0707", address: "7700 Metal Row, Miami, FL",           paymentTerms: 45, category: "Materials",     taxId: "88-7890123", notes: "Long lead times — order early", isActive: true },
  { id: "ven_008", name: "Western Insurance LLC",  email: "billing@westernins.com",    phone: "(503) 555-0808", address: "100 Policy Ln, Portland, OR",         paymentTerms: 30, category: "Insurance",     taxId: "89-8901234", notes: undefined,                    isActive: true },
  { id: "ven_009", name: "Core & Shell Drywall",   email: "ap@coreshelldw.com",        phone: "(615) 555-0909", address: "222 Build Rd, Nashville, TN",         paymentTerms: 30, category: "Subcontractor", taxId: "90-9012345", notes: undefined,                    isActive: true },
  { id: "ven_010", name: "Southeast Utilities",    email: "billing@seutil.com",        phone: "(404) 555-1010", address: "500 Power St, Atlanta, GA",           paymentTerms: 30, category: "Utilities",     taxId: "91-0123456", notes: undefined,                    isActive: true },
];

const now = new Date().toISOString();

export const mockVendors: Vendor[] = vendorData.map((v) => ({
  ...v,
  createdAt: "2025-01-01T00:00:00Z",
  updatedAt: now,
}));
