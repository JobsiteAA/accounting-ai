# JobSite Admin & Accounting Platform

An AI-powered full-stack web application for managing job sites, contractors, invoicing, payroll, and financial reporting — built with React 18, Vite, TypeScript, Tailwind CSS, and Claude AI.

---

## Quick Start

```bash
# 1. Install dependencies (already done)
npm install

# 2. Copy env file and add your Anthropic key
cp .env.example .env
# Edit .env and set VITE_ANTHROPIC_API_KEY=sk-ant-...

# 3. Start the dev server
npm run dev
# → http://localhost:5173
```

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `VITE_ANTHROPIC_API_KEY` | For AI features | Your Anthropic API key from console.anthropic.com |
| `VITE_USE_MOCK_API` | No (default: `true`) | Use mock data instead of live API calls |
| `VITE_APP_NAME` | No | App display name in the topbar |
| `VITE_APP_VERSION` | No | App version string |

> **Note:** The AI features make direct browser requests to the Anthropic API. In production, proxy these through a backend server to keep your API key secure.

---

## Demo Login Accounts

| Email | Password | Role |
|---|---|---|
| admin@jobsite.com | admin123 | Admin |
| accountant@jobsite.com | acct123 | Accountant |
| manager@jobsite.com | mgr123 | Manager |

---

## Feature Map

### Dashboard (`/`)
- 4 KPI stat cards: Active Jobs, Revenue MTD, Pending Invoices, Contractors On Site
- Revenue vs Expenses vs Profit line chart (last 10 months)
- Quick action buttons to create jobs, invoices, payroll runs
- Recent jobs list with status badges

### Job Management (`/jobs`)
- TanStack Table with sorting, filtering, pagination across 50 sample jobs
- Status pipeline: Draft → Active → Completed → Invoiced
- Budget progress bars with spent vs. total tracking
- Job detail dialog with full breakdown
- Export to XLSX / PDF / CSV

### Contractors (`/contractors`)
- 30 contractor profile cards with availability status
- Filter by status (Available / On Site / Unavailable) and skill search
- Detail dialog: contact info, skills, certifications, hourly rate, rating
- Avatar with initials fallback

### Invoicing (`/invoicing`)
- Invoice list with status: Draft, Sent, Paid, Overdue
- Aging report summary cards (total value per status)
- Line-item detail view with tax breakdown
- One-click PDF export per invoice (jsPDF + autoTable)

### Payroll (`/payroll`)
- Payroll run table: contractor, period, hours, rate, gross, tax, net
- Summary cards: total hours, gross pay, tax withheld, net pay
- Tax calculation at 25% withholding rate
- Export to XLSX / PDF / CSV

### Financial Reports (`/reports`)
- P&L bar chart: Revenue, Expenses, Profit per month
- Cash Flow area chart: Inflow vs Outflow
- Summary KPIs: total revenue, expenses, profit, margin %
- Tabbed interface with per-tab export buttons

### AI Assistant Hub (`/ai`)

All tools use the `useCompletion` hook which streams from Claude claude-sonnet-4-20250514.

| Tool | What it does |
|---|---|
| **Invoice Analyzer** | Paste invoice text → Claude extracts structured line items, totals, parties |
| **Contract Summarizer** | Paste contract → Claude outputs Overview, Key Parties, Payment Terms, Risk Flags |
| **Payroll Anomaly Detector** | Load payroll data → Claude flags unusual hours, rates, missing deductions |
| **Job Cost Estimator** | Describe a job → Claude estimates Labor, Materials, Equipment, Overhead, Contingency |
| **Report Narrator** | Load financial data → Claude writes plain-English executive summary with recommendations |

---

## Tech Stack

| Layer | Library |
|---|---|
| Framework | React 18 + Vite 6 |
| Language | TypeScript 5 |
| Styling | Tailwind CSS v3 + shadcn/ui (Radix UI) |
| Routing | React Router v6 |
| Server State | TanStack Query (React Query) v5 |
| Global State | Zustand v5 |
| Forms | React Hook Form + Zod |
| Tables | TanStack Table v8 |
| Charts | Recharts |
| AI | Anthropic SDK / Claude claude-sonnet-4-20250514 |
| Export | jsPDF + jspdf-autotable + xlsx |
| Notifications | Sonner |
| Icons | Lucide React |
| Date Utils | date-fns |

---

## Project Structure

```
src/
├── api/
│   ├── client.ts          # Axios instance + JWT interceptors
│   ├── hooks/             # React Query hooks (useJobs, useInvoices, etc.)
│   └── mock/              # Realistic mock data generators
├── components/
│   ├── ui/                # shadcn base components (Button, Card, Dialog, etc.)
│   ├── layout/            # Sidebar, Topbar, AppLayout
│   └── shared/            # DataTable, StatCard, ExportButton
├── features/
│   ├── dashboard/         # KPI cards + revenue chart
│   ├── jobs/              # Job CRUD table + detail drawer
│   ├── contractors/       # Profile cards + detail view
│   ├── invoicing/         # Invoice list + PDF export
│   ├── payroll/           # Payroll runs + tax helpers
│   ├── reports/           # P&L + cash flow charts
│   └── ai-assistant/      # 5 AI tool panels
├── hooks/
│   ├── useAI.ts           # useCompletion + useStructuredOutput
│   ├── useAuth.ts         # Auth state wrapper
│   └── useExport.ts       # PDF / XLSX / CSV export utilities
├── lib/
│   ├── utils.ts           # cn(), groupBy, sumBy, etc.
│   ├── formatters.ts      # Currency, date, phone formatters
│   ├── tax-helpers.ts     # SE tax, federal bracket calculations
│   └── ai-prompts.ts      # System prompts for each AI tool
├── store/
│   ├── authStore.ts       # JWT auth + mock login + role checks
│   └── uiStore.ts         # Sidebar collapsed + dark mode (persisted)
├── types/index.ts         # All shared TypeScript interfaces
└── pages/LoginPage.tsx    # Login page with demo account switcher
```

---

## Scripts

```bash
npm run dev      # Start dev server with HMR → http://localhost:5173
npm run build    # Production build (TypeScript check + Vite bundle)
npm run preview  # Serve production build locally
npm run lint     # ESLint check
```

---

## Adding Real API Endpoints

1. Set `VITE_USE_MOCK_API=false` in `.env`
2. Update `src/api/client.ts` with your real `baseURL`
3. Replace mock functions in `src/api/hooks/` with real `apiClient.get(...)` calls
4. All React Query caching, loading states, and error handling work automatically

---

## Connecting Real Claude API (Production)

The current `useAI.ts` hook calls the Anthropic API directly from the browser (fine for dev/demo). For production:

1. Create a backend endpoint (Express/Next.js/FastAPI) that wraps the Anthropic SDK
2. Update `src/hooks/useAI.ts` to call your backend endpoint instead
3. Keep `VITE_ANTHROPIC_API_KEY` only on the server

---

Built with Claude Code · Anthropic
