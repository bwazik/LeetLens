# architecture - LeetLens

The current map of the system. **Demo code does not ship in the app.** Problems are authored in scratch folders, gated at publish time, and published to Supabase as data — stored example plans plus a bundled demo module per problem. The app reads text and traces from the database and draws them; the trace endpoint executes the published bundle server-side for a visitor's own input. (A spec/WalkSpec compiler and an LLM pipeline once sat beside this and were removed; see §10 item 8.)

## 1. The shape

```
Browser
  │
  ├─ Problemset / problem pages (server components, static where possible)
  │     ├─ src/lib/problems/queries.ts ── the ONLY reader of problem text
  │     │     └─ src/lib/supabase/server.ts ── service_role client (server-only)
  │     │           └─ Supabase Postgres: problems (+ tags), approaches, traces
  │     └─ getStoredBundles(slug) ── fields, approaches, stored case plans
  │           └─ src/lib/plan.ts (Plan contract) → src/player/ draws any Plan
  │
  ├─ POST /api/trace ── load the published bundle by slug, evaluate it,
  │     run its build(values), answer with plans (src/lib/stored-trace.ts)
  │
  └─ src/components/views/ ── the 12 view kinds a Plan can name

/admin/* ── middleware gate + server actions (signed session, §8)
POST /api/admin/revalidate ── drops the `problems` cache tag (§3)

Offline authoring/publishing (never imported by the app):
  .authoring/<folder>/ (scratch, gitignored) ── demos being written
  scripts/publish-problem.ts ── gate-folder child (isolated) → seed → README
  scripts/gates-core.ts + gate-folder.ts ── the 12 gates (+ mutation, lint)
  scripts/seed/approach-rows.ts ── demo + folder → publish payload (bundle)
  scripts/backfill-text.ts ── fill empty statement fields on live rows
```

## 2. A problem page, end to end

`src/app/problems/[slug]/layout.tsx` is the whole join, and it is now **database-only**:

1. `getProblem(slug)` reads the Supabase row (published, not soft-deleted). No row → `notFound()`. `generateStaticParams` in the same file builds pages from `listProblemSlugs()`, so a newly published row is a newly built page — including a problem published by the seed script with no code deploy at all (the `[slug]` route generates new slugs on demand; `revalidateTag` after seeding makes it immediate).
2. `getStoredBundles(slug)` reads the published approaches and their `traces.plan` payloads. Cases are built by index across approaches: each position is one worked example, every approach contributes its stored plan (or a failure row naming it), fields/labels come from the bundles.
3. The tabs (description / editorial / solutions) render the row's `content`/`editorial`; the player workbench is always the right pane. `…/visualization` redirects to `…/description`. The solutions tab lists approaches from the same bundles.
4. Prev/next/random links come from the published list order (LeetCode number).

No published bundles → the statement still renders, with a "No trace yet" empty state in the right pane.

## 3. Reading, caching, writing

- `src/lib/problems/queries.ts` holds the `"use cache"` readers — `listProblemSlugs()` and `listProblems()` (tag `problems`), `getProblem(slug)` (tags `problems` + `problem:<slug>`), and `getStoredBundles(slug)` (same tags) — all `cacheLife("days")`. The tag, not the lifetime, keeps a page honest. Stored plans are validated on read (`parsePlan`); a plan that no longer validates is skipped, never half-drawn.
- The problem page itself uses **no dynamic APIs**, which is what allows prerendering; the admin therefore lives behind its own session check instead of a cookie read on the public side.
- Writes happen through the publish/backfill scripts (service_role, server-side) or a future admin UI. After a write, `POST /api/admin/revalidate` (admin session required) runs `revalidateTag("problems", "max")`; the next request rebuilds from the database. No deploy, no restart. Inside a route handler the call is `revalidateTag` — `updateTag` is the server-action form and throws there (Next 16).
- Row content is validated on read: `problemContentSchema` (`src/lib/problems/types.ts`) parses the `content` JSONB; a malformed row fails the read loudly instead of rendering half a statement.

## 4. The published bundle (what a "demo" is now)

Authoring produces a **scratch folder** (`.authoring/<camelCase>/`, gitignored, deleted after publishing) holding the same files a demo folder always held: `source.ts` (runnable code with `// @step` markers — the text that runs is the text that was shown), `views.ts`, `input.ts`, `reference.ts`, `examples.ts`, `provenance.ts`, `index.ts` exporting one `DemoSpec` (`src/lib/demo.ts`). Imports are `../../src/lib/...` plus the folder's own files — never another scratch folder.

`scripts/publish-problem.ts` gates that folder (isolated child, §6), then publishes per approach (`scripts/seed/approach-rows.ts`):

| Published thing          | Where                                                                                                               | Contract                                                                                                 |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| problem text             | `problems` row                                                                                                      | derived from the demo label + provenance + `content.json` (fetched from LeetCode at publish when absent) |
| approach source/metadata | `approaches` row (`source`, name, idea, position)                                                                   | one per approach, upserted by `(problem_id, slug)`                                                       |
| finished example plans   | `traces.plan` JSONB: `{views, layout, fields, entry, watch, notes, bundleText, isDefault, cases: [{values, plan}]}` | `cases[i]` is the plan for `examples[i]`; this is what §2 draws                                          |
| demo module bundle       | `bundleText` on the **default** approach's payload only                                                             | self-contained CJS (zod external), evaluated by `/api/trace` (§5)                                        |

`source_hash` (sha256 over source+watch+notes+views+bundle) makes re-seeding idempotent and drift detectable. Re-publishing the same scratch folder rewrites identical rows.

## 5. The trace engine, in two places

- **At publish time**, inside the bundle: `src/lib/trace/run.ts` compiles `// @step name [if expr]` markers into capture calls in the demo's own source text, records watched values per beat (a step ceiling turns runaway walks into an error sentence), and `src/lib/plan.ts`'s `toPlan` shapes the recording. The bundle carries this code (minus zod, supplied by the endpoint) so publish-time and request-time builds are the same code.
- **At request time**, `/api/trace` (`src/app/api/trace/route.ts` + `src/lib/stored-trace.ts`): the request carries only a slug and field values as strings. The endpoint loads the bundle **from the database** (never from the request), evaluates it with a `require` that allows only `zod`/`zod/mini`, and calls the demo's own `build(values)` per approach — exact parsers, context builders and result formats, no re-implementation. Answers mirror the old worker reply shape (`{ok, approaches, defaultId, noAnswer}`); an approach that throws contributes its sentence as the error when none succeed.

Displayed code is executed code: a beat's line number is derived from the source text, never passed by hand, and notes fill `{watched}` placeholders from the recorded run — so a note's numbers cannot go stale (see `glossary.md`).

**The plan** (`src/lib/plan.ts`): `{schema, id, title, input, result, quote?, code[], legend?, layout?, views[], steps[]}`; a step is `{i, line, marker, note, vars}` with tagged recorded values (`src/lib/trace/values.ts`). View kinds: `array` (named pointers + tones), `tree`, `graph`, `grid`, `groups`, `trie`, `queue`, `stack`, `heap`, `linked`, `map` (shape `map` or `set`), `scalar` — drawn by `src/components/views/*` through `ViewSpecRenderer`. Layout is one canvas + at most two panels; anything not named in `layout` is not drawn. Tones are a closed set (`digit`, `bracket`, `letter`, `hot`, `out`, `pair`, plus empty) with a `.cell--<tone>` rule each in `src/styles/views.css`.

The player (`src/player/Player.tsx`) is a pure function of a plan: step index, play/speed, keyboard (←/→/Space/Home/End/R), a debug table of the code's own declared variables, at most two rail panels with a draggable divider. It fetches nothing and knows no problem.

## 6. Gates and publishing

`scripts/gates-core.ts` (`runGates`) is the standard every problem must pass **at publish time**: contract, state, pointers, beats, execute, differential, examples, markers, readable, visible, reach, goldens — plus the mutation gate in `scripts/generate/mutate.ts`, lint, and (where the child can spawn it) a typecheck filter, all run by `scripts/gate-folder.ts` in a child process with an empty environment. `--record` writes the scratch folder's goldens (`<folder>/__golden__/`, used only during that publish), so the goldens gate compares the run against traces recorded in the same publish — the _stored cases in the database_ are the durable record afterwards.

`scripts/publish-problem.ts --folder <path> [--pattern "Name"] [--skip-seed]` runs: gates (isolated child) → payload → problem/approach/trace/tag upserts → README problem list regenerated **from the database** (published problems grouped by their pattern tags; approaches counted from the table). `--skip-seed` stops after the gates and payload summary. `scripts/backfill-text.ts` fills empty statement fields on live rows from LeetCode (the manual `backfill-text.yml` workflow runs it).

`scripts/seed/patterns.ts` holds the teaching order (17 patterns + the pre-pattern set) used for tags and the README grouping. Its demo-id lists are historical/authoring guidance now — the database tags are the live record.

A committed fixture demo (`scripts/seed/fixtures/twoSum167/`) exists solely so the test suite can exercise the gates, the bundler and the player without a registry of real demos.

## 7. The database

`supabase/migrations/`, applied in filename order:

| File                                     | What it does                                                                                                                                                                                                       |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `20261203000001_init.sql`                | the v1 schema (problems, approaches, traces, tags, and the never-used company/study/explore/daily/revision tables); RLS on everywhere, **no policies** — service_role bypasses RLS, anon/authenticated get nothing |
| `20261203000002_seed_problems.sql`       | the first 3 problems + tags (idempotent)                                                                                                                                                                           |
| `20261203000003_difficulty_nullable.sql` | `difficulty` becomes nullable                                                                                                                                                                                      |
| `20261203000004_seed_demos.sql`          | the problems the registry then had, seeded from it                                                                                                                                                                 |
| `20261203000005_leetcode_text.sql`       | statement/examples/constraints/difficulty copied from LeetCode's GraphQL for rows that had none                                                                                                                    |
| `20261203000006_acceptance.sql`          | adds `problems.acceptance` (33 of 44 live rows carry values; the app does not read it yet)                                                                                                                         |
| `20261205000001_gen_telemetry.sql`       | LLM-era telemetry (`gen_runs`, `gen_calls`, `provider_state`, reshaped `gate_runs`) — all empty, writers deleted                                                                                                   |
| `20261210000001_drop_unused_tables.sql`  | **written, not yet applied**: drops the empty unused tables above (verified 0 rows 2026-12-10). Apply in the Supabase SQL editor when ready                                                                        |

Live tables today: `problems` (44 rows), `tags`/`problem_tags` (pattern tags), `approaches` (50), `traces` (50, one per approach, payload per §4). Everything else from `0001`/`0001`-telemetry is empty pending the drop migration.

## 8. Admin and the write path

Public pages never read cookies. `/admin/*` is gated twice: `src/middleware.ts` (matcher `/admin/:path*`, login page exempt, redirect preserves `next`) and `requireAdmin()` at the top of every server action. The session is one signed cookie (`ll_admin`, HMAC-SHA256 over the body keyed with `AUTH_SECRET`, 8h TTL — `src/lib/admin/session.ts`); login verifies a scrypt hash (`ADMIN_PASSWORD_HASH`, `src/lib/admin/password.ts`) and is rate-limited per IP (`src/lib/admin/rate-limit.ts`). `/admin` itself is currently a stub: sign-in state + sign-out, `export const instant = false` so it is never prerendered. Real writes today go through the publish/backfill scripts, not a UI.

## 9. Module boundaries (who knows what)

| Module                                                    | Owns                                                                             | Must not know                                                          |
| --------------------------------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `src/app/`                                                | routes: pages, admin gate, `revalidate`, `trace` endpoint                        | problem tables directly (goes through `lib/problems`)                  |
| `src/lib/problems/queries.ts`                             | every read of problem text **and** published bundles; the cache tags             | rendering, authoring                                                   |
| `src/lib/supabase/server.ts`                              | the service_role client                                                          | anything client-side (`server-only`)                                   |
| `src/lib/trace/`                                          | run a source, record every beat (used inside demo bundles and at publish)        | any problem, any view                                                  |
| `src/lib/plan.ts`, `src/lib/demo.ts`, `src/lib/schema.ts` | the presentation contract (Plan/ViewSpec), the demo contract, plan validation    | any problem                                                            |
| `src/lib/stored-trace.ts`                                 | evaluate a published bundle; the endpoint's reply types                          | the database (queries.ts reads; this evaluates)                        |
| `src/player/`, `src/components/`                          | draw a plan: stepper, views, site chrome                                         | any problem name                                                       |
| `.authoring/<folder>/` (scratch, gitignored)              | one problem being written: source, views, input, reference, examples, provenance | other folders, the app (publish scripts import it, the app never does) |
| `scripts/publish-problem.ts`                              | scratch folder → gates → Supabase → README                                       | rendering                                                              |
| `scripts/gates-core.ts`, `gate-folder.ts`                 | the twelve gates (+ mutation, lint) and their isolated child                     | the site's rendering, secrets (empty env)                              |
| `scripts/seed/approach-rows.ts`                           | one demo + folder → publish payload (plans + bundle)                             | the database (publish writes)                                          |
| `scripts/seed/patterns.ts`                                | the teaching order (tags, README grouping)                                       | runtime rendering                                                      |

## 10. Known contradictions and leftovers (current)

1. **Closed**: the two bundle-less published rows (75 Sort Colors, 169 Majority Element) were deleted from the database on 2026-12-10; published rows and published bundles now agree at 42 problems / 50 approaches.
2. **The drop migration is written but not applied** (`20261210000001`): the empty v1/telemetry tables still exist in the live DB. Apply it in the SQL editor, or delete the file and record why they stay.
3. **`problems.acceptance` carries data (33 rows) that no code reads.** The problemset CSS already reserves an acceptance column; wiring it is a small feature, dropping it would destroy the data.
4. **CI proves compilation and logic, not content.** `ci.yml` builds with dummy Supabase env (compile-only) and runs fixture/unit tests; demo quality is enforced at publish time on the author's machine, and page generation against the real database happens at deploy. A green CI is not proof a production build works against the live DB.
5. **Advertised env names:** `.env.example` now lists only names that are read (`SUPABASE_URL` was missing until the publish work added it; the previously listed unread names were removed). `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_URL` coexist because the app reads the former and the scripts the latter — set both to the same project URL.
6. **`typecheck` needs `next typegen` first** on a fresh tree: `LayoutProps` is generated into `.next/types`, not committed. CI does this; a bare `npm run typecheck` fails with "Cannot find name 'LayoutProps'" until then. The gate child's own typecheck filter also reports "unavailable" on Windows (it spawns `npx` without a shell) — it never silently passes a _found_ error, but it can miss one; the publish flow's lint gate and the repo typecheck cover the gap.
7. **Bundle payloads are the big rows now:** each demo's bundle (zod external) plus its cases is tens of KB (Edit Distance's cases alone ~400 KB). Total published traces are a few MB — fine for Postgres, but `getStoredBundles` pulls a problem's payloads per page generation; the cache tags are what keep that cheap.
8. **Closed by removal:** the in-repo demo registry (`src/demos/`), its golden/contract/registry test suites, the registry-based seed scripts, the spec/WalkSpec compiler, the LeetCode facts tooling, and the LLM pipeline (with its AI panel, API routes and `ai-generate` workflow) have all been deleted. Recoverable from git history if ever wanted back. The 42 published problems' sources remain recoverable the same way, and every published approach also carries its full source text in `approaches.source`.
9. **Two helpers with similar names:** `scripts/generate/leetcode.ts` (fetch LeetCode text for a slug — used by publish/backfill) is not the deleted facts tooling. The `scripts/generate/` directory name survives only because four non-LLM utilities still live there: `menu`, `mutate`, `shape` (gates) and `leetcode` (publish/backfill).

## 11. What the repo does not establish

- **No backup or restore is recorded** for Supabase, and no monitoring/alerting is configured in the repo. DB-held traces raise the stakes: a lost `traces` table loses every published demo until re-published from recovered scratch folders (git history has the pre-deletion folders).
- **No performance numbers** (bundle size, page speed, trace-endpoint latency under load) are measured anywhere.
- **Whether the live Vercel/Supabase projects match these migrations and env names** is outside the repo; `README.md` states the intended shape (Next.js on Vercel, Supabase Postgres).
