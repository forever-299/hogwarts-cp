# Project memory

## Product intent & audience

- Hogwarts Competitive Programming Platform: full-stack, responsive CP platform themed as a Hogwarts dark-academia experience.
- Core features: problem library (12 curated + Codeforces API sync), Monaco coding workspace (C++, Python, Java), house system, leaderboards, contests, 1v1 realtime battles, AI hint assistant (3-level progressive hints), daily challenge, weekly points chart.
- Audience: students/competitive programmers; playful gamified framing via House Cup.

## Brand personality & voice

- Dark-academia Hogwarts aesthetic; playful in-universe tone while remaining a real, production-quality tool.
- Honesty in UX: no fake success messages — missing integrations show clear notices instead.
- harrypotter.com is the approved visual reference; mimic its mood using royalty-free stock imagery (real castles/halls), not copyrighted movie assets.

## Visual design & UX direction

- JSX + Tailwind + lucide-react icons; `@/` path alias for imports.
- harrypotter.com-mirrored styling: Cinzel engraved all-caps serif for display headings; deep midnight night-sky palette, gold-rimmed cards, warm glowing gold buttons, vignette edges, gold scrollbar, starfield inner pages; floating candles, drifting fog, star twinkle, golden shimmer headline, slow hero parallax; full-screen castle-under-stars hero, layered candlelit/foggy backgrounds, gold-framed "postcard" strips with italic captions.
- Dashboard-centric UX: points, solved count, streak, global rank, charts, upcoming contests.
- Realtime battle updates; shared scoring engine feeds houses/leaderboards/contests.
- GitHub-style **gold heatmap** of submissions on Dashboard and Profile: merges academy + Codeforces + LeetCode daily activity, per-day per-platform hover breakdown, totals + active days summary; shows academy-only with a link-hint if no external accounts linked.

## Decisions, constraints & rationale

- Scoring engine (verified end-to-end): accepted submission → 10 points, streak update, ledger entry.
- External platform sync (Codeforces ratings + LeetCode stats via profile-sync service, with cache tables) is surfaced in the frontend: prominent link/sync panel on Profile, stat cards (rating, solved counts, easy/medium/hard) on Profile and Dashboard, links out to each platform.
- Sync service upgraded to capture ~1 year of daily activity per platform each sync (stored in existing stats cache, no schema change): full history from Codeforces API; LeetCode limited to current + previous calendar year via a combined calendar request. Deployed.
- Codeforces sync via 3 deployed edge functions (problem import, judging, AI hints).
- Code execution delegated to Judge0 through server-side functions; keys server-only. Blocked pending `JUDGE0_URL` + `JUDGE0_API_KEY` secrets — UI shows notice until then.
- AI hints run on Groq (user's existing key/endpoint, prompts unchanged). User explicitly forbids any OpenAI/GPT models. Groq catalog audit: `qwen/qwen3.8-27b` is the only usable non-OpenAI chat model with the existing key (Llama enterprise-only/deprecated; GPT-OSS excluded). Switch pending user approval; alternative provider (e.g. Together AI) if Llama required.
- Auth uses real sessions; build + typecheck pass as of last verification.

## Open questions & assumptions

- Which hint model to adopt: `qwen/qwen3.8-27b` on Groq vs. Llama via another provider — pending user decision.
- When will Judge0 secrets be added to unlock execution?
- Codeforces-synced problems coexist with curated ones; dedupe/quality policy not yet defined.
- Restyle depth across all inner pages assumed acceptable incrementally; user may request further page-level polish.