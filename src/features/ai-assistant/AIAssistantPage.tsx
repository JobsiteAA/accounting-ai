import { useState } from "react";
import { Bot, FileText, FileSearch, AlertTriangle, Calculator, BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";
import { InvoiceAnalyzer } from "./tools/InvoiceAnalyzer";
import { ContractSummarizer } from "./tools/ContractSummarizer";
import { PayrollAnomalyDetector } from "./tools/PayrollAnomalyDetector";
import { JobCostEstimator } from "./tools/JobCostEstimator";
import { ReportNarrator } from "./tools/ReportNarrator";

const TOOLS = [
  { id: "invoice", label: "Invoice Analyzer", icon: FileText, description: "Extract line items from invoice text", component: InvoiceAnalyzer },
  { id: "contract", label: "Contract Summarizer", icon: FileSearch, description: "Summarize contracts into key points", component: ContractSummarizer },
  { id: "payroll", label: "Payroll Anomaly Detector", icon: AlertTriangle, description: "Flag unusual payroll entries", component: PayrollAnomalyDetector },
  { id: "jobcost", label: "Job Cost Estimator", icon: Calculator, description: "Estimate cost breakdown for any job", component: JobCostEstimator },
  { id: "narrator", label: "Report Narrator", icon: BarChart3, description: "Plain-English financial summaries", component: ReportNarrator },
] as const;

type ToolId = typeof TOOLS[number]["id"];

export function AIAssistantPage() {
  const [activeTool, setActiveTool] = useState<ToolId>("invoice");
  const active = TOOLS.find((t) => t.id === activeTool)!;
  const ActiveComponent = active.component;

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
          <Bot className="h-6 w-6 text-amber-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AI Assistant Hub</h1>
          <p className="text-muted-foreground">Powered by Claude — intelligent tools for your accounting workflow</p>
        </div>
      </div>

      {/* API Key Notice */}
      {!import.meta.env.VITE_ANTHROPIC_API_KEY && (
        <div className="flex items-center gap-3 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg text-sm">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
          <p className="text-amber-800 dark:text-amber-300">
            <strong>No API key configured.</strong> Add <code className="bg-amber-100 dark:bg-amber-900 px-1 rounded">VITE_ANTHROPIC_API_KEY</code> to your <code>.env</code> file to enable AI features.
          </p>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Tool Sidebar */}
        <div className="lg:w-64 shrink-0">
          <nav className="space-y-1">
            {TOOLS.map(({ id, label, icon: Icon, description }) => (
              <button
                key={id}
                onClick={() => setActiveTool(id)}
                className={cn(
                  "w-full text-left flex items-start gap-3 px-4 py-3 rounded-lg transition-colors",
                  activeTool === id
                    ? "bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-400"
                    : "hover:bg-muted text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium">{label}</p>
                  <p className="text-xs opacity-70 mt-0.5">{description}</p>
                </div>
              </button>
            ))}
          </nav>
        </div>

        {/* Active Tool Panel */}
        <div className="flex-1 min-w-0">
          <ActiveComponent />
        </div>
      </div>
    </div>
  );
}
