// Supabase Edge Function: codeforces-sync
// Pulls real problems from the public Codeforces API and upserts them into the
// problems table. No API key needed for the public problemset endpoint.
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface CfProblem {
  contestId?: number;
  index: string;
  name: string;
  rating?: number;
  tags: string[];
  solvedCount?: number;
}

interface CfResponse {
  status: string;
  result?: { problems: CfProblem[] };
}

function difficultyFor(rating: number): string {
  if (rating <= 1200) return "Easy";
  if (rating <= 1600) return "Medium";
  return "Hard";
}

function pointsFor(rating: number): number {
  return Math.max(10, Math.round((rating - 700) / 15));
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const count = Math.min(Number(body?.count) || 30, 60);

    const res = await fetch(
      "https://codeforces.com/api/problemset.problems",
      { signal: AbortSignal.timeout(15000) }
    );
    if (!res.ok) {
      return new Response(
        JSON.stringify({ error: `Codeforces API returned ${res.status}. Sample problems remain available.` }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data: CfResponse = await res.json();
    if (data.status !== "OK" || !data.result?.problems) {
      return new Response(
        JSON.stringify({ error: "Codeforces API response was not OK. Sample problems remain available." }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const problems = data.result.problems
      .filter((p) => p.rating && p.rating >= 800 && p.rating <= 1600)
      .sort((a, b) => (b.solvedCount ?? 0) - (a.solvedCount ?? 0))
      .slice(0, count);

    if (problems.length === 0) {
      return new Response(
        JSON.stringify({ error: "No suitable problems returned from Codeforces." }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const rows = problems.map((p, i) => ({
      slug: `cf-${p.contestId}-${p.index.toLowerCase()}`,
      cf_id: `${p.contestId}${p.index}`,
      title: p.name,
      rating: p.rating!,
      difficulty: difficultyFor(p.rating!),
      tags: p.tags.slice(0, 3),
      points: pointsFor(p.rating!),
      description:
        `Imported from Codeforces (${p.contestId}${p.index}). ` +
        `Solve it on the original site for the full statement, samples and constraints. ` +
        `This card tracks your academy progress and awards ${pointsFor(p.rating!)} house points.`,
      sample_input: "",
      sample_output: "",
      source: "codeforces",
      url: `https://codeforces.com/problemset/problem/${p.contestId}/${p.index}`,
      popularity: Math.min(100, Math.round((p.solvedCount ?? 0) / 1000)) + i,
    }));

    const { error: upsertError } = await supabase
      .from("problems")
      .upsert(rows, { onConflict: "slug" });

    if (upsertError) {
      return new Response(
        JSON.stringify({ error: `Database error: ${upsertError.message}` }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        message: `Imported ${rows.length} problems from Codeforces. Open one to solve it on the original site; points still count here.`,
        imported: rows.length,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: `Codeforces is unreachable from here (${err.message}). The curated sample problems below are fully solvable.`,
      }),
      { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
