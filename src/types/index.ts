// ─── Auth ────────────────────────────────────────────────────────────────────
export type UserRole = "Admin" | "Accountant" | "Manager";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}

// ─── Jobs ────────────────────────────────────────────────────────────────────
export type JobStatus = "Draft" | "Active" | "Completed" | "Invoiced";

export interface Job {
  id: string;
  title: string;
  client: string;
  location: string;
  status: JobStatus;
  startDate: string;
  endDate: string;
  budget: number;
  spent: number;
  contractorIds: string[];
  description: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Contractors ─────────────────────────────────────────────────────────────
export type ContractorStatus = "Available" | "On Site" | "Unavailable";

export interface Contractor {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: ContractorStatus;
  skills: string[];
  certifications: string[];
  hourlyRate: number;
  location: string;
  joinedDate: string;
  totalJobs: number;
  rating: number;
  avatar?: string;
}

// ─── Invoices ────────────────────────────────────────────────────────────────
export type InvoiceStatus = "Draft" | "Sent" | "Paid" | "Overdue";

export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  jobId: string;
  jobTitle: string;
  client: string;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  lineItems: InvoiceLineItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  notes?: string;
}

// ─── Payroll ─────────────────────────────────────────────────────────────────
export type PayrollStatus = "Pending" | "Processed" | "Paid";

export interface PayrollEntry {
  id: string;
  contractorId: string;
  contractorName: string;
  period: string;
  hoursWorked: number;
  hourlyRate: number;
  grossPay: number;
  taxWithheld: number;
  netPay: number;
  status: PayrollStatus;
  jobId: string;
  jobTitle: string;
  processedDate?: string;
}

// ─── Accounts Payable ────────────────────────────────────────────────────────
export type BillStatus = "Draft" | "Approved" | "Scheduled" | "Partial" | "Paid" | "Overdue" | "Voided";
export type PaymentMethod = "Check" | "ACH" | "Wire" | "Credit Card" | "Cash";
export type VendorCategory =
  | "Materials" | "Labor" | "Equipment" | "Subcontractor"
  | "Overhead" | "Utilities" | "Insurance" | "Other";

export interface Vendor {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  paymentTerms: number;   // Net days (15/30/60/90)
  category: VendorCategory;
  taxId?: string;
  notes?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BillLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface BillPayment {
  id: string;
  billId: string;
  paymentDate: string;
  amount: number;
  method: PaymentMethod;
  reference?: string;
  notes?: string;
  createdAt: string;
}

export interface Bill {
  id: string;
  billNumber: string;
  vendorId: string;
  vendorName: string;
  jobId?: string;
  jobTitle?: string;
  status: BillStatus;
  category: VendorCategory;
  referenceNumber?: string;
  issueDate: string;
  dueDate: string;
  lineItems: BillLineItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  amountPaid: number;
  amountDue: number;
  pdfUrl?: string;
  notes?: string;
  payments: BillPayment[];
  createdAt: string;
  updatedAt: string;
}

// ─── Waivers ─────────────────────────────────────────────────────────────────
export type WaiverType =
  | "Conditional Progress"
  | "Unconditional Progress"
  | "Conditional Final"
  | "Unconditional Final";

export type WaiverStatus = "Requested" | "Sent" | "Signed" | "Expired" | "Voided";

export interface Waiver {
  id: string;
  waiverNumber: string;
  type: WaiverType;
  status: WaiverStatus;
  jobId?: string;
  jobTitle?: string;
  invoiceId?: string;
  invoiceNumber?: string;
  contractorId: string;
  contractorName: string;
  claimantName: string;
  ownerName: string;
  propertyAddress?: string;
  throughDate: string;
  paymentAmount: number;
  exceptions?: string;
  requestedDate: string;
  sentDate?: string;
  signedDate?: string;
  expiryDate?: string;
  documentUrl?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Reports ─────────────────────────────────────────────────────────────────
export interface MonthlyFinancials {
  month: string;
  revenue: number;
  expenses: number;
  profit: number;
}

export interface CashFlowEntry {
  date: string;
  inflow: number;
  outflow: number;
  balance: number;
}

// ─── Activity ────────────────────────────────────────────────────────────────
export type ActivityType = "job" | "invoice" | "payroll" | "contractor";

export interface ActivityItem {
  id: string;
  type: ActivityType;
  title: string;
  description: string;
  timestamp: string;
  user: string;
}

// ─── Dashboard KPIs ──────────────────────────────────────────────────────────
export interface DashboardKPIs {
  activeJobs: number;
  revenueMTD: number;
  pendingInvoices: number;
  contractorsOnSite: number;
  revenueChange: number;
  jobsChange: number;
  invoicesChange: number;
  contractorsChange: number;
}
