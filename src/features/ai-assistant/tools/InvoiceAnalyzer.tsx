import { useState } from "react";
import { Loader2, Sparkles, RotateCcw } from "lucide-react";
import { useCompletion } from "@/hooks/useAI";
import { AI_PROMPTS } from "@/lib/ai-prompts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const EXAMPLE = `INVOICE #2025-0042
From: Hartwell Electrical Supply Co.
To: Metro Infrastructure LLC
Date: March 15, 2025  Due: April 14, 2025

Qty  Description                        Unit Price    Total
20   #12 AWG THHN Wire (100ft rolls)    $48.00        $960.00
4    20A Circuit Breakers               $22.50        $90.00
1    200A Main Breaker Panel            $345.00       $345.00
8    Electrical Outlets (Commercial)    $12.75        $102.00
     Labor – Journeyman (24 hrs)        $95.00/hr     $2,280.00

Subtotal: $3,777.00
Tax (8.5%): $321.05
TOTAL DUE: $4,098.05`;

export function InvoiceAnalyzer() {
  const [input, setInput] = useState("");
  const { text, loading, error, run, reset } = useCompletion();

  function handleRun() {
    if (!input.trim()) return;
    run(AI_PROMPTS.invoiceAnalyzer.system, AI_PROMPTS.invoiceAnalyzer.userTemplate(input));
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Invoice Analyzer</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Paste invoice text</Label>
            <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => setInput(EXAMPLE)}>
              Load example
            </Button>
          </div>
          <Textarea
            placeholder="Paste raw invoice text here..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="min-h-[200px] font-mono text-xs"
          />
        </div>

        <div className="flex gap-2">
          <Button onClick={handleRun} disabled={loading || !input.trim()} className="gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {loading ? "Analyzing..." : "Analyze Invoice"}
          </Button>
          {(text || error) && (
            <Button variant="outline" size="sm" onClick={() => { reset(); setInput(""); }}>
              <RotateCcw className="h-4 w-4" />
            </Button>
          )}
        </div>

        {error && (
          <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md text-sm text-destructive">
            {error}
          </div>
        )}

        {text && (
          <div className="p-4 bg-muted rounded-lg">
            <p className="text-xs font-medium text-muted-foreground mb-2">AI ANALYSIS</p>
            <pre className="text-sm whitespace-pre-wrap font-mono leading-relaxed">{text}</pre>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
