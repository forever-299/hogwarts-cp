# Project memory

## Product intent & audience

- Hogwarts Competitive Programming Platform: full-stack, responsive CP platform themed as a Hogwarts dark-academia experience.
- Core features: problem library (12 curated + Codeforces API sync), Monaco coding workspace (C++, Python, Java), house system, leaderboards, contests, 1v1 realtime battles, AI hint assistant (3-level progressive hints), daily challenge, weekly points chart.
- Auth is lightweight: entering any username creates/remember a student record (no formal auth flow).
- Audience: students/competitive programmers; playful gamified framing via House Cup.

## Brand personality & voice

- Dark-academia Hogwarts aesthetic; playful in-universe tone ("Enter the academy") while remaining a real, production-quality tool.
- Honesty in UX: no fake success messages — missing integrations show clear notices instead.
- Official Harry Potter site (harrypotter.com) is the approved visual reference; mimic its mood but use royalty-free stock imagery (real castles/halls), not copyrighted movie assets.

## Visual design & UX direction

- JSX + Tailwind + lucide-react icons; `@/` path alias for imports.
- Restyled to mirror harrypotter.com (visuals only; zero functional changes):
  - Typography: Cinzel engraved all-caps serif for display headings/pages/cards/section titles; existing serif/body fonts kept for readability.
  - Palette/atmosphere: deep midnight night-sky palette, gold-rimmed cards, warm glowing gold buttons, vignette edges, gold scrollbar, starfield on inner pages.
  - Animations: floating candles with flickering glows, drifting fog layers, star twinkle, golden shimmer sweeping headline text, slow parallax on hero.
  - Imagery: full-screen castle-under-stars hero, layered backgrounds (gothic great hall, candlelit library, misty forest), gold-framed "postcard" strips with italic captions; candlelit hall scene on the entry gateway.
- Dashboard-centric UX unchanged: points, solved count, streak, global rank, charts, upcoming contests.
- Realtime updates for battle results; shared scoring engine feeds houses/leaderboards/contests.

## Decisions, constraints & rationale

- Scoring engine (verified end-to-end): accepted submission → 10 points, streak update, ledger entry; test users cleaned up after verification.
- Codeforces sync via 3 deployed edge functions (problem import, judging, AI hints).
- External code execution delegated to Judge0 through server-side functions; keys server-only, never in browser. Blocked pending `JUDGE0_URL` + `JUDGE0_API_KEY` secrets — UI shows notice until then.
- AI hints run on Groq (user's existing key/endpoint, prompts unchanged). User explicitly forbids any OpenAI/GPT models.
- Groq catalog audit (verified): `qwen/qwen3.8-27b` is the only usable non-OpenAI chat model with the existing key (Llama models enterprise-only/deprecated; GPT-OSS excluded by no-OpenAI rule). Recommended switch pending user approval; alternative is another provider (e.g. Together AI) if Llama is required.
- Vite React framework; build + typecheck pass as of last verification (incl. post-restyle build).

## Open questions & assumptions

- Which hint model to adopt: `qwen/qwen3.8-27b` on Groq vs. relocating Llama to another provider — decision pending from user.
- When will Judge0 secrets be added to unlock execution?
- User identity is username-only — may need real auth before production.
- Codeforces-synced problems coexist with curated ones; dedupe/quality policy not yet defined.
- Restyle depth across all inner pages (beyond landing/gateway/layout) assumed acceptable incrementally; user may request further page-level polish.