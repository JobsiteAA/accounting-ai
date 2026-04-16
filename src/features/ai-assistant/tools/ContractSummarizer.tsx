import { useState } from "react";
import { Loader2, Sparkles, RotateCcw } from "lucide-react";
import { useCompletion } from "@/hooks/useAI";
import { AI_PROMPTS } from "@/lib/ai-prompts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const EXAMPLE = `SUBCONTRACTOR AGREEMENT
This Agreement is entered into as of March 1, 2025, between Metro Infrastructure LLC ("Company") and John Smith Electrical ("Subcontractor").

1. SCOPE OF WORK: Subcontractor shall perform all electrical work at 4200 Commerce Blvd, Los Angeles, CA as per attached Schedule A.
2. PAYMENT: Company shall pay Subcontractor $95/hour for journeyman labor, invoiced bi-weekly. Payment within 30 days of invoice receipt.
3. TERM: March 15, 2025 through June 30, 2025, subject to project completion.
4. TERMINATION: Either party may terminate with 14 days written notice. Company may terminate immediately for cause.
5. INSURANCE: Subcontractor shall maintain $2M general liability and workers compensation insurance naming Company as additional insured.
6. PENALTIES: Delays caused by Subcontractor shall incur liquidated damages of $500/day.
7. CONFIDENTIALITY: Subcontractor shall not disclose client information for 2 years post-contract.`;

export function ContractSummarizer() {
  const [input, setInput] = useState("");
  const { text, loading, error, run, reset } = useCompletion();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Contract Summarizer</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Paste contract text</Label>
            <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => setInput(EXAMPLE)}>Load example</Button>
          </div>
          <Textarea
            placeholder="Paste contract text here..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="min-h-[200px] text-xs"
          />
        </div>
        <div className="flex gap-2">
          <Button onClick={() => run(AI_PROMPTS.contractSummarizer.system, AI_PROMPTS.contractSummarizer.userTemplate(input))} disabled={loading || !input.trim()} className="gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {loading ? "Summarizing..." : "Summarize Contract"}
          </Button>
          {(text || error) && <Button variant="outline" size="sm" onClick={() => { reset(); setInput(""); }}><RotateCcw className="h-4 w-4" /></Button>}
        </div>
        {error && <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md text-sm text-destructive">{error}</div>}
        {text && <div className="p-4 bg-muted rounded-lg"><p className="text-xs font-medium text-muted-foreground mb-2">AI SUMMARY</p><div className="text-sm whitespace-pre-wrap leading-relaxed">{text}</div></div>}
      </CardContent>
    </Card>
  );
}
