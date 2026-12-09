# Hogwarts CP — Magical Competitive Programming Platform

A full-stack competitive programming platform with a Hogwarts dark-academia theme.
Built with React, TypeScript, Tailwind CSS, Supabase, Monaco Editor, Recharts and
Supabase Edge Functions.

## What is implemented

- **Landing page** — animated hero, four-house showcase, features, live house-cup totals.
- **Entry flow** — lightweight username login: first entry creates a profile, later
  entries resume it (persisted in localStorage). No passwords by design.
- **Dashboard** — points, problems solved, streak, global rank, weekly points chart,
  daily challenge, upcoming contests, recent submissions, solved counter.
- **Problem library** — search, difficulty and tag filters, sorting, pagination,
  difficulty badges, points, solve status.
- **Coding workspace** — Monaco editor (C++ / Python / Java), problem statement,
  samples, custom stdin, run + submit, submission history, verdict display,
  progressive AI hint assistant. Code runs for real through Judge0 (public CE
  endpoint by default, no key needed).
- **House system** — join one of four houses, per-house colors and identity, top
  contributors, House Cup totals.
- **Leaderboards** — global ranking, weekly vs all-time toggle, streaks, house labels.
- **Contests** — live/upcoming/finished states, join, host-your-own (with problem
  picker), auto scoreboard fed by accepted submissions during the live window.
- **1v1 battles** — challenge by username or open challenge, realtime updates via
  Supabase Realtime, winner decided by first accepted solution.
- **Gamification** — points ledger, XP, streaks, achievement badges derived from
  real activity.

## Scoring engine

All scoring runs through the `record_submission` Postgres function (SECURITY
DEFINER): it records the submission and, on a first-time Accepted verdict, awards
points to the user's profile and house, updates the daily streak, writes a ledger
entry, and updates contest scores and battle outcomes. Points can never be
double-awarded for the same problem.

## External integrations (optional, keys stay server-side)

| Integration | Purpose | Secrets needed | Behavior without keys |
|---|---|---|---|
| Judge0 | Real code execution | none required | Works out of the box via the public `https://ce.judge0.com` endpoint. Optionally set `JUDGE0_URL`, `JUDGE0_API_KEY` (sent as `X-Auth-Token`), and `JUDGE0_HOST` (for RapidAPI-hosted instances) to use a private or paid instance. If the public endpoint rate-limits or requires a key, errors surface clearly. |
| Groq | AI hint assistant | `GROQ_API_KEY` | Falls back to built-in per-tag offline hints. Free key at https://console.groq.com |
| Codeforces | Real problem import | none (public API) | Sync button reports if Codeforces is unreachable; curated sample problems always remain. |

Secrets are read inside Supabase Edge Functions only (`judge0-execute`,
`ai-hint`) — never in browser code.

## Database

Twelve tables in the public schema: houses, profiles, problems, contests,
contest_problems, submissions, contest_participants, battles, battle_participants,
user_points, achievements, user_achievements. RLS is enabled on every table with
anon + authenticated policies because the app intentionally uses username-only
demo login (documented per migration). Apply migrations via the Supabase MCP tool.

## Scripts

- `npm run dev` — start the dev server
- `npm run build` — production build
- `npm run typecheck` — TypeScript check
