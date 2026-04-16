import { useState } from "react";
import { Loader2, Sparkles, RotateCcw } from "lucide-react";
import { useCompletion } from "@/hooks/useAI";
import { AI_PROMPTS } from "@/lib/ai-prompts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const EXAMPLE = `Commercial electrical panel upgrade at a 3-story office building in Los Angeles.
- Building size: 12,000 sq ft
- Upgrading from 400A to 800A three-phase service
- Installing new 42-circuit panel with arc fault protection
- Rewiring 6 floors of common area lighting to LED
- Adding 20 new 20A circuits for office equipment
- Work to be completed within 3 weeks`;

export function JobCostEstimator() {
  const [input, setInput] = useState("");
  const { text, loading, error, run, reset } = useCompletion();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Job Cost Estimator</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Describe the job</Label>
            <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => setInput(EXAMPLE)}>Load example</Button>
          </div>
          <Textarea
            placeholder="Describe the job scope, location, size, and any special requirements..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="min-h-[160px]"
          />
        </div>
        <div className="flex gap-2">
          <Button onClick={() => run(AI_PROMPTS.jobCostEstimator.system, AI_PROMPTS.jobCostEstimator.userTemplate(input))} disabled={loading || !input.trim()} className="gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {loading ? "Estimating..." : "Estimate Costs"}
          </Button>
          {(text || error) && <Button variant="outline" size="sm" onClick={() => { reset(); setInput(""); }}><RotateCcw className="h-4 w-4" /></Button>}
        </div>
        {error && <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md text-sm text-destructive">{error}</div>}
        {text && <div className="p-4 bg-muted rounded-lg"><p className="text-xs font-medium text-muted-foreground mb-2">COST ESTIMATE</p><div className="text-sm whitespace-pre-wrap leading-relaxed">{text}</div></div>}
      </CardContent>
    </Card>
  );
}
