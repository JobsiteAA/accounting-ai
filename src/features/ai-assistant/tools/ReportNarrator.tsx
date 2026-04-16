import { useState } from "react";
import { Loader2, Sparkles, RotateCcw } from "lucide-react";
import { useCompletion } from "@/hooks/useAI";
import { AI_PROMPTS } from "@/lib/ai-prompts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useMonthlyFinancials } from "@/api/hooks/usePayroll";
import { formatCurrency } from "@/lib/formatters";

export function ReportNarrator() {
  const { data: financials = [] } = useMonthlyFinancials();
  const [input, setInput] = useState("");
  const { text, loading, error, run, reset } = useCompletion();

  function loadFinancialData() {
    const totalRev = financials.reduce((s, m) => s + m.revenue, 0);
    const totalExp = financials.reduce((s, m) => s + m.expenses, 0);
    const totalProfit = financials.reduce((s, m) => s + m.profit, 0);
    const margin = totalRev > 0 ? ((totalProfit / totalRev) * 100).toFixed(1) : "0";
    const monthly = financials.map((m) => `${m.month}: Revenue ${formatCurrency(m.revenue)}, Expenses ${formatCurrency(m.expenses)}, Profit ${formatCurrency(m.profit)}`).join("\n");
    setInput(`FINANCIAL REPORT — Last 10 Months\n\nTotals:\nRevenue: ${formatCurrency(totalRev)}\nExpenses: ${formatCurrency(totalExp)}\nProfit: ${formatCurrency(totalProfit)}\nMargin: ${margin}%\n\nMonthly Breakdown:\n${monthly}`);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Report Narrator</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Financial data to narrate</Label>
            <Button variant="ghost" size="sm" className="text-xs h-7" onClick={loadFinancialData}>Load current data</Button>
          </div>
          <Textarea
            placeholder="Paste financial report data here..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="min-h-[200px] font-mono text-xs"
          />
        </div>
        <div className="flex gap-2">
          <Button onClick={() => run(AI_PROMPTS.reportNarrator.system, AI_PROMPTS.reportNarrator.userTemplate(input))} disabled={loading || !input.trim()} className="gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {loading ? "Writing..." : "Narrate Report"}
          </Button>
          {(text || error) && <Button variant="outline" size="sm" onClick={() => { reset(); setInput(""); }}><RotateCcw className="h-4 w-4" /></Button>}
        </div>
        {error && <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md text-sm text-destructive">{error}</div>}
        {text && (
          <div className="p-4 bg-muted rounded-lg">
            <p className="text-xs font-medium text-muted-foreground mb-3">AI NARRATIVE</p>
            <div className="text-sm leading-relaxed space-y-2">
              {text.split("\n").filter(Boolean).map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
