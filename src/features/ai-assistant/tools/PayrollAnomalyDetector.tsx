import { useState } from "react";
import { Loader2, Sparkles, RotateCcw } from "lucide-react";
import { useCompletion } from "@/hooks/useAI";
import { AI_PROMPTS } from "@/lib/ai-prompts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { usePayroll } from "@/api/hooks/usePayroll";
import { formatCurrency } from "@/lib/formatters";

export function PayrollAnomalyDetector() {
  const { data: payroll = [] } = usePayroll();
  const [input, setInput] = useState("");
  const { text, loading, error, run, reset } = useCompletion();

  function loadPayrollData() {
    const summary = payroll.slice(0, 15).map((p) =>
      `${p.contractorName} | ${p.period} | ${p.hoursWorked}hrs | ${formatCurrency(p.hourlyRate)}/hr | ${formatCurrency(p.grossPay)} gross | ${p.status}`
    ).join("\n");
    setInput(`Payroll Data (${payroll.length} entries shown):\n\n${summary}`);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Payroll Anomaly Detector</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Payroll data to analyze</Label>
            <Button variant="ghost" size="sm" className="text-xs h-7" onClick={loadPayrollData}>Load current payroll</Button>
          </div>
          <Textarea
            placeholder="Paste payroll CSV or data here..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="min-h-[200px] font-mono text-xs"
          />
        </div>
        <div className="flex gap-2">
          <Button onClick={() => run(AI_PROMPTS.payrollAnomalyDetector.system, AI_PROMPTS.payrollAnomalyDetector.userTemplate(input))} disabled={loading || !input.trim()} className="gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {loading ? "Scanning..." : "Detect Anomalies"}
          </Button>
          {(text || error) && <Button variant="outline" size="sm" onClick={() => { reset(); setInput(""); }}><RotateCcw className="h-4 w-4" /></Button>}
        </div>
        {error && <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md text-sm text-destructive">{error}</div>}
        {text && <div className="p-4 bg-muted rounded-lg"><p className="text-xs font-medium text-muted-foreground mb-2">ANOMALY REPORT</p><div className="text-sm whitespace-pre-wrap leading-relaxed">{text}</div></div>}
      </CardContent>
    </Card>
  );
}
