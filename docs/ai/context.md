# context - LeetLens

## The project in one line

LeetLens shows each LeetCode problem the way LeetCode does — statement on the left, code-sized pane on the right — except the right pane is a **player that walks the algorithm one step at a time**: the array, the map, the pointers and the answer at every beat of the code that actually ran. The steps are measured by executing the displayed source, not narrated. There are no user accounts; the only privileged surface is a one-password admin.

## The stack (from `package.json` and the config files, not from memory)

| Item        | What is actually in the repo                                                                                                                                                                                                                                                                                                         |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Framework   | Next.js `16.5.0` (App Router, `cacheComponents`, partial prefetching), React `19.3.1`                                                                                                                                                                                                                                                |
| Language    | TypeScript 5, `strict: true`, alias `@/*` → `src/*` (`tsconfig.json`)                                                                                                                                                                                                                                                                |
| Styling     | Tailwind CSS `4.3.3` (`@tailwindcss/turbopack` loader in `next.config.ts`, `@import "tailwindcss"` in `src/styles/tokens.css`) plus hand-written CSS in `src/styles/` (8 files). Light is the default; dark is the same palette swapped, measured off leetcode.com, chosen before paint by the inline script in `src/app/layout.tsx` |
| Animation   | `motion` — pulses on changed cells in the player                                                                                                                                                                                                                                                                                     |
| Markdown    | `react-markdown` + `remark-gfm` (editorial and solutions)                                                                                                                                                                                                                                                                            |
| Database    | Supabase Postgres. One server-only client (`src/lib/supabase/server.ts`, service_role key, `server-only` import guard). No ORM, no anon access: RLS is on with no policies                                                                                                                                                           |
| Validation  | Zod — problem content (`src/lib/problems/types.ts`), plan schema (`src/lib/schema.ts`)                                                                                                                                                                                                                                               |
| Tests / CI  | Vitest (`vitest.config.ts`, node by default, jsdom per file), ESLint, GitHub Actions (`.github/workflows/ci.yml`)                                                                                                                                                                                                                    |
| Hosting     | Vercel (problem pages are static) + Supabase. No `vercel.json` in the repo                                                                                                                                                                                                                                                           |
| Not present | Any user auth library, ORM, end-to-end tests, an LLM generation pipeline (removed), a spec/WalkSpec compiler (removed)                                                                                                                                                                                                               |

`next` and `react` are pinned to exact versions in `package.json`; the rest use `^`. This Next version has breaking changes from older Next — `AGENTS.md` says to read `node_modules/next/dist/docs/` before writing code, and Next generates that block itself.

## Pages and routes

| Route                                         | File                                                                                                     | Data source                                                                                          |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `/` (the problemset)                          | `src/app/page.tsx` → `src/components/problemset/Problemset.tsx`                                          | `listProblems()` (Supabase, cached)                                                                  |
| `/about`                                      | `src/app/about/page.tsx`                                                                                 | static                                                                                               |
| `/problems/[slug]`                            | `src/app/problems/[slug]/layout.tsx` — the shell; left pane tabs, right pane always the player workbench | `getProblem(slug)` (Supabase) × the demo folder in the registry                                      |
| `…/description`, `…/editorial`, `…/solutions` | `src/app/problems/[slug]/{description,editorial,solutions}/page.tsx`                                     | the problem row's `content` / `editorial`                                                            |
| `…/visualization`                             | `src/app/problems/[slug]/visualization/page.tsx`                                                         | redirects to `…/description` (the trace lives in the right pane now; the old address only redirects) |
| `/admin`                                      | `src/app/admin/page.tsx`                                                                                 | signed-in stub page ("the CRUD screens land in the admin phase") + sign-out                          |
| `/admin/login`                                | `src/app/admin/login/page.tsx`                                                                           | the one door in: password form → `login` server action                                               |
| `POST /api/admin/revalidate`                  | `src/app/api/admin/revalidate/route.ts`                                                                  | the only API route left: drops the `problems` cache tag, admin session required                      |

`generateStaticParams` reads the published slugs, so publishing a row publishes a static page. A problem with no demo folder still renders its statement, with a "No trace yet" card where the player would be.

## Two halves, one page (the thing to understand first)

A problem page is **two independent sources joined by slug**:

1. **The words live in Supabase.** The `problems` row (statement, examples, constraints, difficulty, editorial) is written by the publish/backfill scripts and read only through `src/lib/problems/queries.ts`. No row, no page (`notFound()`).
2. **The drawing lives in published bundles.** Each published problem's `approaches`/`traces` rows hold its fields, approach sources, finished example plans, and a bundled demo module. Demo folders were deleted from the repo: they are now scratch authoring input (`.authoring/<folder>/`, gitignored), gated and published by `scripts/publish-problem.ts`, never shipped. No bundle, no trace — but the page still renders.

For each worked example, the layout draws one stored `Plan` per approach from the published bundles and hands them to the client as data. Nothing is computed in the browser except rendering; a visitor's own input is run server-side by `POST /api/trace`, which evaluates the published bundle (see `architecture.md` §5). An approach with no stored case for a case position shows a failure row with the reason, rather than being skipped (`src/components/problem/failure.test.tsx`).

## Critical rules (break one and the work is wrong)

1. **The code is the truth.** What is not in `src/`, `scripts/` or `supabase/` does not exist. If these documents disagree with the code, the code wins and the document gets fixed in the same change.
2. **The player and views never name a problem.** `src/player/` and `src/components/` draw whatever `Plan` they are handed. A problem name there is a leak.
3. **A scratch demo folder imports only its own files and `src/lib`.** Never another scratch folder, never the app. Nothing in `src/` imports a scratch folder either: the publish scripts do, the app never does.
4. **Only `src/lib/problems/queries.ts` reads the database**, and only `src/lib/supabase/server.ts` creates the client. Server-only: importing it from a client component fails the build instead of shipping the key.
5. **A plan is data, built at publish time and stored.** The text that ran and the text on screen are the same string (`src/lib/trace/run.ts`, inside each published bundle); a beat's line number is read off that text, never passed by hand.
6. **The publish gates are not negotiable.** Never loosen a gate, edit a golden unread, or weaken a fixture test to make a check pass. Fix the scratch demo, or report that it does not draw honestly (see `testing-policy.md`).
7. **Migrations are forward-only.** A new change is a new file in `supabase/migrations/` with its own timestamp; an applied file is never edited.
8. **Deletion is soft.** Problems are unpublished/deleted with `published = false` / `deleted_at`; rows are not hard-deleted by app code (there is no such code today).
9. **Secrets live in `.env.local` only** and never reach a browser, a commit, or chat. `.gitignore` ignores `.env*` except the committed `.env.example`, which lists names only.
10. **The reading chain has one meaning.** `docs/ai/coding-standards.md` and `docs/ai/security-policy.md` are the two governing files: read together, in the same session, whatever the change is. A row in the `AGENTS.md` table is the minimum on top of them. The full chain is a founding read, done once.

## Environment variables (these exact names, from `.env.example` and the code)

| Variable                    | Read by                                                                                                                            | Required                               |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`  | `src/lib/supabase/server.ts`                                                                                                       | yes, for any page that reads a problem |
| `SUPABASE_URL`              | `scripts/publish-problem.ts`, `scripts/backfill-text.ts` (same project URL; fall back to the NEXT_PUBLIC_ spelling in the scripts) | yes, for publish/backfill              |
| `SUPABASE_SERVICE_ROLE_KEY` | `src/lib/supabase/server.ts`, publish/backfill scripts                                                                             | yes                                    |
| `AUTH_SECRET`               | `src/lib/admin/session.ts` (throws when unset and used)                                                                            | yes, for `/admin`                      |
| `ADMIN_PASSWORD_HASH`       | `src/app/admin/actions.ts` (scrypt hash; `npm run hash-password` prints one)                                                       | yes, for `/admin`                      |

Copy `.env.example` to `.env.local` and fill it in. Nothing secret is committed, and nothing secret reaches a browser: every read happens on the server.

## What the repo does not have (do not expect it)

- No user accounts, progress tracking, or comments. The problemset says so in its own comment (`src/components/problemset/Problemset.tsx`): there is no solved counter because the app keeps no per-user progress.
- No admin CRUD screens. `/admin` is a gate with a sign-out button behind it; problem text and traces are written by the publish script, not a UI.
- No LLM pipeline and no provider keys. New problems are written by a person or a coding agent in a scratch folder, gated at publish time, and seeded to Supabase, following `adding-a-problem.md`.
- No end-to-end/browser tests, no backup script, and no monitoring configuration.
