# coding-standards - LeetLens

**Non-negotiable.** The rules here are extracted from the existing code, not from personal taste. If you need to break one, write the reason in the commit message and tell the owner; do not break it quietly. (This file replaces the old `docs/CONVENTIONS.md`, whose content is folded in here.)

## 1. The ten rules with no argument

1. **Read before you write.** This file and `docs/ai/security-policy.md` are the governing pair: both, in the same session, whatever the change is. A row in the `AGENTS.md` table _Reading by kind of change_ is the minimum on top of them, and the file you are about to change is read in full. `context.md` and `architecture.md` belong to the founding read, and are read again when that row names them.
2. **Do not invent.** No endpoint, column, view kind, tone or feature that is not in the code. What is not in `src/`, `scripts/` or `supabase/` does not exist. If you need something new, that is a new decision — and for a new problem, `adding-a-problem.md` is the shape.
3. **The player and views never name a problem.** `src/player/` and `src/components/` draw any `Plan`. A problem's name lives only in its published DB rows and its scratch authoring folder.
4. **A scratch demo folder imports only its own files and `src/lib`.** Never another scratch folder. And nothing in `src/` imports a scratch folder: publishing is the only bridge, through the database.
5. **Problems are read in one place, with one client.** Only `src/lib/problems/queries.ts` queries the `problems` table; only `src/lib/supabase/server.ts` builds the client, and it is `server-only`. No other file creates a Supabase client for reads.
6. **A plan is data.** The player takes a plan and returns markup: it does not fetch, and it does not know where the plan came from. Nothing in a plan is computed in the browser from scratch — plans are built on the server and handed over as data.
7. **Displayed code is executed code.** A demo's `SOURCE` string is the one artifact: markers compile to captures in that same text, and a beat's line is derived from it. Never hand-pass a line number, and never maintain a second copy of the code for display.
8. **Notes state only what the run recorded.** Note text fills `{watchedName}` placeholders from the captured step. A number typed into a note is true for one input and false for the next — the gates and the contract test will (and should) reject nonsense beats.
9. **No editing applied migrations, published payloads, or gates to make a check pass.** A new migration is a new file; a changed trace is re-published from a fixed scratch folder after the new run is read step by step; a failing gate means the demo is wrong or the approach does not draw honestly — fix the demo or report it (see `testing-policy.md` §4).
10. **No "done" without evidence.** Typecheck (after `next typegen`), lint over the whole repo, the gate/test path for the thing you changed on the real problem, and a look at the page if it is visual. Details in `testing-policy.md`.

### 1.1 What wins when sources disagree

1. **The code wins for the code**: `src/`, `scripts/`. If a document here disagrees, the document gets fixed in the same change.
2. **The migrations win for the database.** If `docs/ai` says one thing and `supabase/migrations/` says another, the SQL wins and the document gets fixed.
3. **Reading any of them is not verification.** A document that says a gate refuses something proves nothing until the gate is run.

## 2. TypeScript and shape

- `strict: true`. No `any` without narrowing (`unknown` plus a check) or an `as` with a comment that explains why.
- Formatting is Prettier (`.prettierrc.json`): 2-space indent, semicolons, double quotes, trailing commas, print width 100. Run `npm run format` on what you touched; do not hand-format against it.
- Types are declared with `interface`/`type` next to the contract that owns them (`Plan`/`ViewSpec` in `src/lib/plan.ts`, `DemoSpec`/`ApproachSpec` in `src/lib/demo.ts`) and exported from there.
- Imports use the `@/*` alias for `src/` cross-folder imports; relative imports inside a demo folder and between neighbouring files (`./source`, `../../lib/...`) are the established shape — follow the file you are in.
- Comments explain **why**, not what. A comment that restates the line below it is noise. The house style is a short prose block over the unit it explains, naming the invariant it protects.

## 3. Pages, player and views

- Server components by default. `'use client'` only where state/effects/browser events live (`src/player/`, components under `src/components/problem/`, `Problemset`).
- A page holds no dynamic API where it can be static: problem pages read through the cached queries and `generateStaticParams`, so they prerender. Anything that must read cookies/headers (the admin) is fenced off from the public side, because a cookie read on a problem page would forfeit prerendering.
- Views draw **recorded values only**: a `ViewSpec` names watch sources (`source`, `pointers[].indexSource`, `tonesSource`, …) and the renderer reads them from the step. A view never computes algorithm state itself; if a drawing needs a derived value, the demo records it as a watch entry.
- Layout rule: **one canvas + at most two panels**. A view not named in `layout` is not drawn — the contract test enforces this and the beat range (5–16 beats by default, or the ceiling an approach declares for itself in `ApproachSpec.beats`).
- Tones are a closed set (`TONES` in `src/lib/plan.ts`); every tone a plan draws needs its `.cell--<tone>` rule in `src/styles/views.css` (`src/demos/tones.test.ts`).
- Icons in components are inline SVG (the house style in `Player.tsx`, `Workbench.tsx`); icon-only buttons carry `aria-label`. Motion respects `prefers-reduced-motion` (`src/styles/tokens.css`).

## 4. Scratch demos and publishing (the shape every problem obeys)

- Scratch folder: `.authoring/<camelCase>/` at the repo root (gitignored, deleted after publishing). The folder name matches the demo `id`. Imports: `../../src/lib/...` plus the folder's own files.
- One approach = one runnable source + its own watch/notes/views. Switching approach switches the run, not just a label.
- `SOURCE` carries `// @step name` (optionally `if <expr>`) after each state change worth drawing. Marker names are the note keys.
- Every watched value is drawn by a named view, or is a declared drawing helper (tone/state/parent arrays a view reads). Every approach declares its `state` entries (structure → view): a watched structure nothing draws, or an approach declaring no state, fails the publish gates (`scripts/gates-core.ts`).
- The input parser's limits are the picture's limits, and `randomValues()` generates **within those same bounds** — the differential gate feeds those inputs through every approach and compares against the independent reference.
- `examples` belong to the problem and are checked independently of the reference, on purpose: a wrong solution written by the same hand cannot agree with them by construction.
- `provenance` is required. A new problem cannot arrive without saying where its words came from.
- Publishing (`scripts/publish-problem.ts`) is the only path from scratch folder to database. Never hand-edit `approaches`/`traces` rows to fix a problem: fix the folder and re-publish.

## 5. Routes and server actions

- The only API route is `POST /api/admin/revalidate`; it verifies the admin session itself (`verifySessionToken`) before `revalidateTag`. Any new route that writes or invalidates follows the same pattern: verify first, then act, JSON answer with a short `error` string.
- Server actions re-check the session themselves (`requireAdmin()` in `src/app/admin/actions.ts`); the middleware is the first fence, not the only one.
- Cache invalidation uses tags: reads tag `problems` / `problem:<slug>` (`cacheTag` + `cacheLife("days")`); a write expires by tag, never by waiting out the lifetime. In a route handler use `revalidateTag(tag, "max")`; `updateTag` is reserved for server actions and throws in handlers.
- New routes are registered the way the existing one is: file under `src/app/api/…/route.ts`, session check first. There is no endpoint registry to update — the absence of a route is the refusal.

## 6. SQL and migrations

- File name is a timestamp prefix + snake_case slug (`20261203000001_init.sql`); files apply **in order** and every file is idempotent where the existing ones are (`insert … on conflict`-style guards, `if not exists`).
- A header comment explains **why** the shape is this way, including the parts deliberately left locked down (e.g. RLS with no policies in `0001`).
- Constraints and unique keys get readable names (`problems_slug_key`, `approaches_problem_slug_key`); partial indexes carry the "live row" predicate (`published and deleted_at is null`).
- `updated_at` is kept honest by the shared `set_updated_at` trigger — do not hand-write it in app code.
- **Never edit an applied migration.** A fix or a removal (e.g. dropping an unused table) is a new file.
- Seed migrations are generated, not hand-written: `npm run seed:sql` prints the SQL from the registry (`scripts/seed/rows.ts`); `npm run seed:remote -- --number N` writes one live row idempotently.

## 7. Comments

- A comment explains **why**, not the line. The standard is all over `src/lib/trace/run.ts` and `src/lib/problems/queries.ts`: name the invariant, the failure it prevents, and what breaks if it is removed.
- Reference the file or gate that enforces the rule when one exists ("a test holds that line") — it turns a comment into a pointer an agent can follow.
- One comment over a whole function beats a comment on every line.

## 8. Next.js in this repo

- `next.config.ts`: `cacheComponents: true`, `partialPrefetching: true`, Turbopack CSS rule for Tailwind. Any new Next API (params, `cookies()`, `headers()`, cache functions, `LayoutProps`) is checked in `node_modules/next/dist/docs/` first — this version differs from older Next in breaking ways, and `AGENTS.md` carries Next's own generated blocks: leave them as they are in the commit.
- Route types (`LayoutProps`) are generated by `npx next typegen` into `.next/types` and are not committed; run typegen before `npm run typecheck` on a fresh tree (CI does).
- `src/app/layout.tsx` is the one place allowed the pre-paint theme script (`dangerouslySetInnerHTML` with a static string) — it runs before paint so dark mode never flashes.
- Output must stay prerenderable for problem pages: no `cookies()`/`headers()`/`Date.now()` reads on the public problem path.

## 9. Naming

| Item                  | Shape                                                                 | Example                                           |
| --------------------- | --------------------------------------------------------------------- | ------------------------------------------------- |
| folder (app)          | kebab-case                                                            | `src/components/problemset/`, `src/lib/problems/` |
| component file        | PascalCase                                                            | `Player.tsx`, `ArrayView.tsx`                     |
| scratch folder        | camelCase in `.authoring/`, matches its id                            | `.authoring/twoSum1/`                             |
| demo/approach id      | kebab, stable (golden filenames use it)                               | `two-sum-1`, `hash-map`                           |
| function and variable | camelCase                                                             | `runProgram`, `viewSpec`                          |
| type                  | PascalCase                                                            | `DemoSpec`, `ViewSpec`, `Plan`                    |
| table and column      | snake_case                                                            | `problem_tags`, `deleted_at`                      |
| cache tag             | `problems` / `problem:<slug>`                                         | `src/lib/problems/queries.ts`                     |
| CSS                   | tokens in `tokens.css`, BEM-ish classes (`player__main`, `cell--hot`) | `src/styles/`                                     |

## 10. Quick bans

- Importing `src/lib/supabase/server.ts` (or anything reading `SUPABASE_SERVICE_ROLE_KEY`) from a client component.
- Naming a problem in `src/player/` or `src/components/`; a scratch folder importing another scratch folder, or app code importing a scratch folder.
- `console.log` in `src/` (the repo has none; scripts may log to stdout/stderr as CLI output).
- A secret in code, a commit, or chat; a key printed by a script.
- Editing an applied migration, a published payload by hand, or a gate to make a check pass.
- Hand-typed numbers in demo notes; hand-passed line numbers in steps; a second copy of demo code for display.
- A large dependency/version bump in the same commit as a behaviour change.
- Writing code in a session where the governing pair (this file + `security-policy.md`) has not been read.
