// Supabase Edge Function: ai-hint
// Proxies hint requests to the Groq API (OpenAI-compatible chat completions).
// The GROQ_API_KEY secret is read server-side and never exposed to the browser.
//
// Required secret (add via Supabase dashboard when you have it):
//   GROQ_API_KEY  your Groq key (free at https://console.groq.com)
// If it is not configured, the function returns a "not_configured" marker and
// the UI falls back to built-in static hints derived from the problem tags.
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { problemTitle, problemTags, problemDescription, hintLevel, revealSolution } =
      await req.json();

    if (!problemTitle) {
      return new Response(
        JSON.stringify({ error: "Missing problem context." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const apiKey = Deno.env.get("GROQ_API_KEY");
    if (!apiKey) {
      return new Response(
        JSON.stringify({
          error: "not_configured",
          message:
            "The AI assistant is not configured yet. Ask an administrator to add the GROQ_API_KEY secret.",
        }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const systemPrompt = revealSolution
      ? "You are a magical coding mentor. The student explicitly asked for the full solution. Provide a clear step-by-step solution with code in C++."
      : `You are a magical coding mentor. Give HINT LEVEL ${hintLevel ?? 1} of 3 only.
Level 1: restate the core concept and what the problem is really asking. Never give algorithm steps.
Level 2: describe a high-level approach or technique (no code, no exact formulas).
Level 3: outline the algorithm in detail with edge cases, but no full code.
Keep it under 180 words. Use a warm, slightly magical tone.`;

    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "qwen/qwen3.8-27b",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: `Problem: ${problemTitle}\nTags: ${(problemTags ?? []).join(", ")}\n\n${(problemDescription ?? "").slice(0, 1500)}`,
          },
        ],
        temperature: 0.7,
        max_tokens: 400,
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!res.ok) {
      const text = await res.text();
      return new Response(
        JSON.stringify({ error: `AI provider error ${res.status}: ${text.slice(0, 200)}` }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await res.json();
    const hint = data.choices?.[0]?.message?.content;
    if (!hint) {
      return new Response(
        JSON.stringify({ error: "The AI returned an unexpected response." }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(JSON.stringify({ hint }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: `Hint request failed: ${err.message}` }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
