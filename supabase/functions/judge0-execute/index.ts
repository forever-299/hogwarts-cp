// Supabase Edge Function: judge0-execute
// Securely proxies code execution to the Judge0 API. Secrets are read
// server-side and never exposed to the browser.
//
// Secrets (all optional):
//   JUDGE0_URL      defaults to the public https://ce.judge0.com
//   JUDGE0_API_KEY  optional; only sent as X-Auth-Token when set
//   (for RapidAPI-hosted instances also set JUDGE0_HOST so the
//   X-RapidAPI-Key / X-RapidAPI-Host headers are used instead)
//
// The public CE endpoint works with no key while its authentication is
// disabled; if it starts returning 401/429 the function surfaces that error.
//
// Payload contract: the browser sends source code and stdin as base64
// (some code contains characters Judge0 cannot accept raw). This function
// submits them to Judge0 with base64_encoded=true and decodes the results.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

// Judge0 language ids: C++ (54), Python 3 (71), Java (62)
const LANG_IDS: Record<string, number> = { cpp: 54, python: 71, java: 62 };

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { code, language, input } = await req.json();
    if (!code || !language) {
      return new Response(
        JSON.stringify({ error: "Missing code or language." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const langId = LANG_IDS[language];
    if (!langId) {
      return new Response(
        JSON.stringify({ error: `Unsupported language: ${language}` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const url = Deno.env.get("JUDGE0_URL") ?? "https://ce.judge0.com";
    const key = Deno.env.get("JUDGE0_API_KEY");
    const rapidApiHost = Deno.env.get("JUDGE0_HOST");

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (rapidApiHost && key) {
      headers["X-RapidAPI-Key"] = key;
      headers["X-RapidAPI-Host"] = rapidApiHost;
    } else if (key) {
      headers["X-Auth-Token"] = key;
    }

    const submitRes = await fetch(`${url}/submissions?base64_encoded=true&wait=true`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        source_code: code,
        language_id: langId,
        stdin: input ?? "",
        cpu_time_limit: 5,
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!submitRes.ok) {
      const text = await submitRes.text();
      const hint =
        submitRes.status === 401 || submitRes.status === 429
          ? " (The public Judge0 endpoint may be rate-limited or require a key — set JUDGE0_API_KEY to use a paid instance.)"
          : "";
      return new Response(
        JSON.stringify({ error: `Judge0 error ${submitRes.status}: ${text.slice(0, 200)}${hint}` }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const result = await submitRes.json();
    const statusId = result.status?.id ?? 0;
    const verdict =
      statusId === 3
        ? "Accepted"
        : statusId === 5
        ? "Time Limit Exceeded"
        : statusId === 6
        ? "Compilation Error"
        : [4, 8, 10, 11, 12].includes(statusId)
        ? "Runtime Error"
        : "Wrong Answer";

    const decode = (v: string | null) =>
      v ? new TextDecoder().decode(Uint8Array.from(atob(v), (c) => c.charCodeAt(0))) : "";

    return new Response(
      JSON.stringify({
        verdict,
        stdout: decode(result.stdout ?? null),
        stderr: decode(result.stderr ?? result.compile_output ?? null),
        time_ms: result.time ? Math.round(parseFloat(result.time) * 1000) : null,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: `Execution failed: ${err.message}` }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
