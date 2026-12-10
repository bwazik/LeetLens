# roadmap - LeetLens

Last updated: 10 December 2026. Demo folders have left the repo: problems are authored in scratch folders, gated at publish time, and published to Supabase (`scripts/publish-problem.ts`); the app reads only database rows and published bundles. The test suite is green (48/48 in CI, 107/107 full). One migration (dropping the empty unused tables) is written but not yet applied — item 4.

## 1. Where things stand

| Area         | State                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Site         | Working: problemset, problem pages (description / editorial / solutions with the player always in the right pane), about                                              |
| Content      | **42 published problems, 50 published approaches** (the 2 former bundle-less rows were deleted 2026-12-10 — item 3)                                                           |
| Problem text | Supabase `problems` rows, written by `publish-problem.ts` / `backfill-text.ts`                                                                                        |
| Demo engine  | `src/lib/trace/` builds plans inside each published bundle at publish time; `/api/trace` evaluates the bundle server-side for visitor inputs                          |
| Gates        | 12 gates in `scripts/gates-core.ts` + mutation/lint, run by the isolated `gate-folder` child **at publish time**; CI tests the gates against a committed fixture demo |
| Tests        | Vitest: 21 files / 107 tests under `npm test`; CI runs a 9-file subset (`npm run test:ci`, 48 tests). Green                                                           |
| Admin        | Login gate + sign-out stub only; no CRUD screens. Writes happen via seed scripts + `POST /api/admin/revalidate`                                                       |
| Authoring    | Scratch folders under `.authoring/` (gitignored, deleted after publishing) → `npm run publish`. No generator, no spec compiler, no repo folders                       |
| Deployment   | Vercel + Supabase (per `README.md`); CI is GitHub Actions. No deploy config in the repo                                                                               |

## 2. Done (from the commit history and the milestone notes)

- **The site and engine**: Next.js App Router with cached server reads (`"use cache"` + tags in `src/lib/problems/queries.ts`), static problem pages from `generateStaticParams`, and cache invalidation by tag (`POST /api/admin/revalidate`) instead of redeploys.
- **The trace engine**: one source string is both the code that runs and the code on screen; `// @step` markers compile into capture calls; notes fill `{watched}` placeholders from the recorded run, so a note can never state a stale number.
- **42 problems in teaching order** (`src/demos/patterns.ts`): the patterns curriculum plus the seven problems that came before the patterns. Each folder: source, views, input parser, independent reference, examples, provenance.
- **The gates and goldens**: twelve gates (contract, state, pointers, beats, execute, differential, examples, markers, readable, visible, reach, goldens) run the same for every problem; 50 stored traces in `src/demos/__golden__/` pin every approach step for step.
- **The admin gate**: scrypt password hash, signed session cookie, per-IP in-memory rate limit, middleware plus a server-action re-check (`security-policy.md` §1–2).
- **Removed — the LLM pipeline**: provider chain/router/telemetry, the generator CLI, the in-site AI panel and its API routes, and the `ai-generate` GitHub workflow. New problems are written in the repo by a person or a coding agent and held to the same gates (`adding-a-problem.md`).
- **Removed — the spec path**: the WalkSpec schema/compiler (`src/lib/spec/`), the legacy→spec converter and conformance suites (`scripts/spec/`), the generated problem index (`src/problems/`), and the LeetCode facts tooling (`scripts/leetcode/`) that fed it. No live problem used it (`specProblems` was empty). Recoverable from git history if ever wanted back; `DECISIONS_M4.md` went with it.
- **Removed — the AI buttons/panel UI** from the problemset and the problem page, with their styles.
- **Traces moved to the database (phase 1 + 2)**: the seed publishes each approach's source and finished example plans into `approaches`/`traces`; `POST /api/trace` then executes the published demo bundle server-side for visitor inputs (exact parsers/context/format, verified plan-for-plan against the folder builds for all 50 approaches / 143 cases). A production build prerenders every page from database rows alone.
- **Demo folders deleted from the repo**: `src/demos/` (42 folders, registry, goldens and their suites) removed after the database held verified copies of everything; authoring is now scratch folder → publish gates → seed (`docs/ai/adding-a-problem.md`). The registry-based seed/gates CLIs were replaced by `publish-problem.ts` and a DB-driven `backfill-text.ts`; `patterns.ts` moved to `scripts/seed/`.
- **Leftovers swept**: create-next-app SVGs in `public/`, unread env names in `.env.example` (and the missing `SUPABASE_URL` added), and `scripts/generate/scaffold.ts` (last consumer deleted with the seed scripts).

## 3. Open, and known from evidence

Ordered by impact. Closed items are kept numbered and marked, so references do not shift.

1. **Closed by the traces move**: the #394/#208 golden drift that kept `test:ci` red is gone with the in-repo goldens — published plans were rebuilt from current code and verified against the database copies (50/50 approaches, 143 cases). The suite is green; demo quality now lives at publish time (`testing-policy.md`).
2. **Closed by the traces move**: the registry-wide contract/golden/structure suites were deleted with the folders — their checks live on as the publish gates (contract gate included) over each new scratch demo, plus fixture coverage in CI.
3. **CI's build is compile-only.** `.github/workflows/ci.yml` builds with dummy Supabase values and `--experimental-build-mode=compile`: it catches config/compile breaks, not page generation or data reads. A green CI is not proof a production build works against the real database.
4. **Schema cleanup is written, not applied.** `20261210000001_drop_unused_tables.sql` drops the verified-empty unused tables (companies/study/explore/daily/revisions + LLM telemetry, all 0 rows); `approaches`/`traces` are now live (50/50) and `problems.acceptance` carries data (33 rows) — apply the migration in the Supabase SQL editor, or delete the file and record why the tables stay.
5. **No admin CRUD.** `/admin` is a gate and a sign-out button. Problem text changes mean editing folders/`content.json` and re-seeding (`npm run seed:remote`), or editing the row directly. Building CRUD screens is a product decision, not a cleanup.
6. **No backup and no monitoring are recorded in the repo** for Supabase or the site. `.github/workflows/backfill-text.yml` exists (manual dispatch, fills empty statement fields); nothing alerts when the site or database is down.
7. **Closed**: scaffold SVGs, unread env names and the orphaned `scaffold.ts` were removed with the folders; `.env.example` now lists only names that are read.
8. **Closed by the removal above**: the spec path and the LLM pipeline. This item stays numbered so older references keep their meaning; both are recoverable from git history.

## 4. Suggested order for what comes next

This order is my judgment, not the owner's decision:

1. **Done**: suite green, traces published and verified, folders deleted (items 1–2 closed above).
2. **Trial-add the next problem the new way**, following `adding-a-problem.md` end to end (scratch folder → publish gates → seed → page play → delete scratch). Note every place the guide is unclear or wrong, and fix the guide in the same change. That trial is the replacement for the deleted generator's job — the fixture publish already exercised the path on an existing problem.
3. **Closed**: the 2 bundle-less rows (75 Sort Colors, 169 Majority Element) were deleted from the database on 2026-12-10; published rows and bundles agree at 42 problems / 50 approaches.
4. **Item 4** — one migration that drops the unused tables/columns, or a note in `architecture.md` saying what each is reserved for.
5. **Item 6** — a recorded backup habit for Supabase (even a manual `pg_dump` step in `release-policy.md` before data-touching migrations).

## 5. Ideas mentioned, never agreed

These came up while discussing this repo and are not in the code. None of them is an agreed plan:

- Per-user progress/accounts (the problemset currently keeps none, by design).
- Admin CRUD screens for problem text (item 5 states the gap, not a design).
- Resurrecting the spec compiler if manual authoring proves too slow (it is in git history).
- Study plans / companies surfaces that the unused tables were laid out for.

## 6. Unverified

- Whether the remote Supabase/Vercel projects match this repo's migrations and env names exactly — that state is outside the repo and not recorded here.
- Whether every migration in `supabase/migrations/` has been applied to the live database, and in order.
- Performance and bundle size are not measured anywhere in the repo.
- No date or order is promised for anything in section 4 beyond item 1.
