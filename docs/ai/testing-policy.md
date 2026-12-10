# testing-policy - LeetLens

## 1. The first truth: demo quality is enforced at publish time, not in CI

Demos no longer live in the repo, so there is no registry-wide golden/contract suite anymore. Instead, **every problem is gated at publish time** on the author's machine: `scripts/publish-problem.ts` runs the isolated gate child (`scripts/gate-folder.ts`, empty environment) over the scratch folder — all 12 gates plus mutation and lint — and refuses to seed anything that fails. What CI (`npm run test:ci`, 9 files) covers is the machinery those gates and the runtime depend on, exercised against one committed fixture demo (`scripts/seed/fixtures/twoSum167/`). Reading `docs/ai` is not a check either: a document that says a gate refuses something proves nothing until the gate is run.

## 2. What is actually checked, and what "I verified it" means

| #   | Check                 | Command                                                                                              | What it proves                                                                                                                                                                                                               |
| --- | --------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Route types           | `npx next typegen`                                                                                   | generates `.next/types` (`LayoutProps` etc.) — a prerequisite, not a committed artifact. Skip it and `typecheck` fails on a fresh tree                                                                                       |
| 2   | Typecheck             | `npm run typecheck` (`tsc --noEmit`)                                                                 | strict Typescript over the whole repo (scratch folders under `.authoring/` are included when present)                                                                                                                        |
| 3   | Lint                  | `npm run lint` (whole repo, never a file list)                                                       | ESLint + `eslint-config-next` rules                                                                                                                                                                                          |
| 4   | CI tests              | `npm run test:ci`                                                                                    | failure rows, stored-bundle evaluation, plan schema round-trips, demo contract helpers, player, gate-folder isolation, seed payloads, the 12 gates over the fixture demo (plus wrong-solution mutants), gate honesty helpers |
| 5   | Full tests            | `npm test`                                                                                           | every test file in the repo (a superset of #4; view component tests included)                                                                                                                                                |
| 6   | Publish gates         | `npm run publish -- --folder <path> [--skip-seed]`                                                   | the 12 gates + mutation + lint on one scratch demo, in the isolated child; `--record` writes its goldens beside it for that run                                                                                              |
| 7   | Build (compile-only)  | `npx next build --experimental-build-mode=compile` with dummy Supabase env (what CI does)            | bundling/config breaks. It does **not** prove page generation or data reads against the real database                                                                                                                        |
| 8   | Real page/build check | `npm run build && npm start` with real env, then open the page; `POST /api/trace` for a custom input | stored bundles render, and live re-runs execute the published bundle server-side                                                                                                                                             |

Default Vitest environment is `node` on purpose (the trace runner must see the same globals as a build); a component test opts into jsdom with `// @vitest-environment jsdom` at the top (`vitest.config.ts`).

### 2.1 What the suites guarantee

- **`scripts/gates.test.ts`** — the fixture demo passes all 12 gates; deliberately wrong mutations of its solutions are rejected; a wrong solution with a wrong reference still fails the examples gate; runaway sources fail as sentences (wall clock / step ceiling); marker line attribution matches the TypeScript parser. The gates are: contract, state, pointers, beats, execute, differential, examples, markers, readable, visible, reach, goldens (`runGates` in `scripts/gates-core.ts`).
- **`scripts/gate-folder.test.ts`** — the isolated child reports a shape failure as its only result and runs nothing after it.
- **`scripts/seed/approach-rows.test.ts` + `src/lib/stored-trace.test.ts`** — the publish payload for the fixture carries its entry/watch/notes and one bundle (on the default approach), its stored cases equal the plans the demo builds, and evaluating the bundle server-side rebuilds those plans exactly.
- **`src/lib/schema.test.ts`** — a plan crossing a JSON boundary validates, and refuses wrong versions / missing fields by name.
- **`src/components/problem/failure.test.tsx`** — an approach that cannot draw a case is shown on the page with its reason, never skipped silently.
- **View/component tests** (`src/components/views/*.test.tsx`, `src/player/Player.test.tsx`) — rendering and stepping behaviour against a fixture plan.

### 2.2 Goldens now

Goldens (`<folder>/__golden__/*.trace.json`) exist only inside a scratch folder during its publish: `gate-folder --record` writes them, the goldens gate compares the run against them in the same publish, and afterwards the **stored cases in the database are the durable record**. There is no repo-wide golden suite to regenerate; if a published plan must change, fix the scratch folder (recover it from `approaches.source` + the other files, or git history) and re-publish.

## 3. Before you say "done"

- `npx next typegen` (once per fresh tree), then `npm run typecheck` and `npm run lint` passed on the last version of the work — not before the final edit.
- If you published a problem: its publish gates all passed on that exact folder, the seed wrote the rows you expected, and the page was opened on a production build and played — including one custom input through `/api/trace`.
- If you touched the player/views/CSS: the page was opened on a production build with real env and the changed path was exercised (play it, edit an input, switch approach) — a passing build does not prove a view draws.
- If you touched SQL: the migration applies in order, never an edited applied file; any rows it supersedes were re-seeded/re-published, not hand-patched.
- If you touched admin/auth or `/api/trace`: a real call with the right session/values, a call without (401 / 404 shape), and a bad value (the expected refusal sentence).
- If you touched `next.config.ts` or `src/middleware.ts`: `/admin` without a session redirects, `/admin/login` opens, a problem page still prerenders.

## 4. The rule that does not bend

Never loosen a gate, edit a golden unread, weaken a fixture assertion, or change a published payload by hand to make a check pass. Fix the demo (in its scratch folder), or report that the approach does not draw honestly. A reported "this approach cannot be drawn correctly" is a correct outcome; a green suite bought by editing the fixture is a defect.

## 5. What is missing (proposals, not present)

- A CI build against page generation/reads (today: compile-only with dummy env, §2 row 7). Demo content correctness lives at publish time by design now; CI cannot re-verify live DB payloads without secrets.
- Coverage of every gate's specialised regression cases (the pointer/state/readable/visible suites that once ran against three real demos now run against the one fixture; the gates themselves still run in full at publish).
- Any browser/e2e test: no Playwright, no screenshot checks. Visual verification is manual, on a production build.
- A test that the live Supabase schema matches `supabase/migrations/` — drift there is invisible to every suite above. (The drop migration in `20261210000001_drop_unused_tables.sql` is written but unapplied; see `roadmap.md`.)

If the owner asks for more coverage, the reasonable order is: a CI smoke that builds with seeded data, then richer gate fixtures. Until then, §2 is the minimum and no agent may call a change "covered" when it is not in that list.
