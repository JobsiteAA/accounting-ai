import { useState, useCallback } from "react";
import type { ZodSchema } from "zod";
import { toast } from "sonner";

const API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY;
const MODEL = "claude-sonnet-4-20250514";

interface CompletionState {
  text: string;
  loading: boolean;
  error: string | null;
}

interface StructuredState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

/**
 * useCompletion — calls Claude and streams the response text back.
 * Works via the Anthropic Messages API directly from the browser.
 * NOTE: In production, proxy this through a backend to keep the API key secret.
 */
export function useCompletion() {
  const [state, setState] = useState<CompletionState>({ text: "", loading: false, error: null });

  const run = useCallback(async (systemPrompt: string, userPrompt: string) => {
    if (!API_KEY) {
      const msg = "No VITE_ANTHROPIC_API_KEY set. Add your key to .env to use AI features.";
      setState({ text: "", loading: false, error: msg });
      toast.error(msg);
      return;
    }

    setState({ text: "", loading: true, error: null });

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": API_KEY,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: 2048,
          stream: true,
          system: systemPrompt,
          messages: [{ role: "user", content: userPrompt }],
        }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status} ${response.statusText}`);
      }

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split("\n").filter((l) => l.startsWith("data: "));

        for (const line of lines) {
          const jsonStr = line.slice(6);
          if (jsonStr === "[DONE]") continue;
          try {
            const parsed = JSON.parse(jsonStr);
            if (parsed.type === "content_block_delta" && parsed.delta?.text) {
              accumulated += parsed.delta.text;
              setState({ text: accumulated, loading: true, error: null });
            }
          } catch {
            // skip malformed chunks
          }
        }
      }

      setState({ text: accumulated, loading: false, error: null });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "AI request failed";
      setState({ text: "", loading: false, error: msg });
      toast.error(msg);
    }
  }, []);

  const reset = useCallback(() => setState({ text: "", loading: false, error: null }), []);

  return { ...state, run, reset };
}

/**
 * useStructuredOutput — calls Claude and attempts to parse JSON matching a Zod schema.
 */
export function useStructuredOutput<T>(schema: ZodSchema<T>) {
  const [state, setState] = useState<StructuredState<T>>({ data: null, loading: false, error: null });

  const run = useCallback(async (systemPrompt: string, userPrompt: string) => {
    if (!API_KEY) {
      const msg = "No VITE_ANTHROPIC_API_KEY set.";
      setState({ data: null, loading: false, error: msg });
      toast.error(msg);
      return;
    }

    setState({ data: null, loading: true, error: null });

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": API_KEY,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: 2048,
          system: systemPrompt + "\n\nRespond ONLY with valid JSON. No markdown, no explanation.",
          messages: [{ role: "user", content: userPrompt }],
        }),
      });

      if (!response.ok) throw new Error(`API error: ${response.status}`);

      const json = await response.json();
      const raw = json.content[0]?.text ?? "";

      // Strip markdown code fences if present
      const cleaned = raw.replace(/^```json?\n?/, "").replace(/\n?```$/, "").trim();
      const parsed = schema.parse(JSON.parse(cleaned));
      setState({ data: parsed, loading: false, error: null });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to parse AI response";
      setState({ data: null, loading: false, error: msg });
      toast.error(msg);
    }
  }, [schema]);

  const reset = useCallback(() => setState({ data: null, loading: false, error: null }), []);

  return { ...state, run, reset };
}
