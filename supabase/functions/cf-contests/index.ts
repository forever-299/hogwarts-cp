// Edge Function: cf-contests
// Pulls REAL upcoming Codeforces contests from the official public API
// (https://codeforces.com/api/contest.list) and upserts them into public.contests
// with source='codeforces'. Public endpoint — no auth required to read the list,
// but we only allow calls from signed-in users to avoid abuse.

import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace("Bearer ", "");
    if (!token) return json({ error: "Sign in to refresh global contests." }, 401);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );
    const { data: authData } = await supabase.auth.getUser(token);
    if (!authData?.user) return json({ error: "Invalid session." }, 401);

    const res = await fetch("https://codeforces.com/api/contest.list", {
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) return json({ error: `Codeforces API returned ${res.status}` }, 502);
    const body = await res.json();
    if (body.status !== "OK" || !Array.isArray(body.result)) {
      return json({ error: body.comment ?? "Unexpected Codeforces response" }, 502);
    }

    // contest.list returns future contests first, then past ones (phase FINISHED).
    // Keep upcoming + recently finished (last 7 days) for a "past contests" view.
    const nowSec = Math.floor(Date.now() / 1000);
    const upcoming = body.result.filter((c: any) => c.phase === "BEFORE");
    const recentPast = body.result.filter(
      (c: any) => c.phase === "FINISHED" && nowSec - (c.end_time ?? c.startTimeSeconds) < 7 * 86400
    );
    const keep = [...upcoming, ...recentPast].slice(0, 30);

    const rows = keep.map((c: any) => ({
      source: "codeforces",
      external_id: String(c.id),
      title: c.name as string,
      description:
        (c.type === "ICPC" ? "ICPC rules — ACM-style ranking. " : "Codeforces round. ") +
        (c.frozen ? "" : "Standard scoring."),
      starts_at: new Date(c.startTimeSeconds * 1000).toISOString(),
      ends_at: new Date((c.startTimeSeconds + c.durationSeconds) * 1000).toISOString(),
      url: `https://codeforces.com/contests/${c.id}`,
      created_by: null,
    }));

    if (rows.length > 0) {
      const { error: upsertErr } = await supabase
        .from("contests")
        .upsert(rows, { onConflict: "source,external_id" });
      if (upsertErr) return json({ error: `Could not save contests: ${upsertErr.message}` }, 500);
    }

    return json({ ok: true, imported: rows.length, upcoming: upcoming.length });
  } catch (err) {
    return json({ error: err?.message ?? "Sync failed." }, 502);
  }
});
