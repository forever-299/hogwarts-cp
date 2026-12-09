// Edge Function: profile-sync
// Fetches and caches third-party competitive programming stats for the caller:
//   provider=codeforces, handle=<handle>  -> rating, max rating, rank, solved counts
//   provider=leetcode,   handle=<handle>  -> total solved by difficulty (public GraphQL)
// Results are stored in public.external_profiles (service role, bypasses RLS for write).
// The caller must be an authenticated user; their profile row is found by auth_user_id.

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

async function fetchCodeforces(handle: string) {
  const [infoRes, subsRes] = await Promise.all([
    fetch(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`, {
      signal: AbortSignal.timeout(15000),
    }),
    fetch(
      `https://codeforces.com/api/user.status?handle=${encodeURIComponent(handle)}&from=1&count=10000`,
      { signal: AbortSignal.timeout(20000) }
    ),
  ]);
  if (!infoRes.ok) throw new Error(`Codeforces returned ${infoRes.status} for user.info`);
  const info = await infoRes.json();
  if (info.status !== "OK" || !info.result?.[0]) {
    throw new Error(info.comment ?? "Handle not found on Codeforces");
  }
  const u = info.result[0];

  let solvedUnique = 0;
  let totalSubs = 0;
  if (subsRes.ok) {
    const subs = await subsRes.json();
    if (subs.status === "OK" && Array.isArray(subs.result)) {
      totalSubs = subs.result.length;
      const ok = new Set<string>();
      for (const s of subs.result) {
        if (s.verdict === "OK" && s.problem?.name) ok.add(s.problem.name);
      }
      solvedUnique = ok.size;
    }
  }

  return {
    handle: u.handle,
    rating: u.rating ?? null,
    maxRating: u.maxRating ?? null,
    rank: u.rank ?? null,
    maxRank: u.maxRank ?? null,
    contribution: u.contribution ?? 0,
    solvedUnique,
    totalSubmissions: totalSubs,
    titlePhoto: u.titlePhoto ?? null,
  };
}

async function fetchLeetCode(handle: string) {
  const res = await fetch("https://leetcode.com/api/user_profile/", {
    method: "POST",
    headers: { "Content-Type": "application/json", Referer: "https://leetcode.com" },
    body: JSON.stringify({
      query: `query userPublicProfile($username: String!) {
        allQuestionsCount { difficulty count }
        matchedUser(username: $username) {
          submitStats: submitStatsGlobal {
            acSubmissionNum { difficulty count }
          }
        }
      }`,
      variables: { username: handle },
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`LeetCode returned ${res.status}`);
  const body = await res.json();
  const matched = body?.data?.matchedUser;
  if (!matched) throw new Error("LeetCode user not found");
  const ac = matched.submitStats?.acSubmissionNum ?? [];
  const out: Record<string, number> = {};
  for (const d of ac) out[d.difficulty.toLowerCase()] = d.count;
  return {
    handle,
    easy: out.easy ?? 0,
    medium: out.medium ?? 0,
    hard: out.hard ?? 0,
    total: (out.easy ?? 0) + (out.medium ?? 0) + (out.hard ?? 0),
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Identify the caller from their JWT (requires a signed-in user).
    const token = authHeader.replace("Bearer ", "");
    if (!token) return json({ error: "Sign in to sync profiles." }, 401);
    const { data: authData } = await supabase.auth.getUser(token);
    const user = authData?.user;
    if (!user) return json({ error: "Invalid session." }, 401);

    const { provider, handle } = await req.json();
    if (!provider || !handle || typeof handle !== "string") {
      return json({ error: "provider and handle are required." }, 400);
    }
    const trimmed = handle.trim().slice(0, 100);

    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("auth_user_id", user.id)
      .maybeSingle();
    if (!profile) return json({ error: "No student profile linked to this account." }, 404);

    let data: unknown;
    if (provider === "codeforces") {
      data = await fetchCodeforces(trimmed);
    } else if (provider === "leetcode") {
      data = await fetchLeetCode(trimmed);
    } else {
      return json({ error: `Unsupported provider: ${provider}` }, 400);
    }

    // Remember the handle on the profile row and cache the stats.
    await supabase
      .from("profiles")
      .update(
        provider === "codeforces"
          ? { codeforces_handle: trimmed }
          : { leetcode_handle: trimmed }
      )
      .eq("id", profile.id);

    await supabase
      .from("external_profiles")
      .upsert(
        { profile_id: profile.id, provider, handle: trimmed, data, synced_at: new Date().toISOString() },
        { onConflict: "profile_id,provider" }
      );

    return json({ ok: true, provider, data });
  } catch (err) {
    return json({ error: err?.message ?? "Sync failed." }, 502);
  }
});
