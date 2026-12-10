# glossary - LeetLens

The terms here mean exactly what they mean in the code. If a term is not here, it is not a concept in this project.

## The demo and its run

| Term              | Actual meaning                                                                                                                                                                                                                                                    |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **demo**          | one problem as authored code: a scratch folder's exported `DemoSpec` (`src/lib/demo.ts`), gated and bundled at publish time. After publishing it lives on only as database rows (source + bundle + plans)                                                         |
| **approach**      | one way of solving a problem, with its own runnable source, watch list, notes and views (`ApproachSpec`). Switching approach switches the run, not just a label                                                                                                   |
| **beat / step**   | one recorded moment: a `// @step` marker firing during a run. A `Step` is `{i, line, marker, note, vars}`. "Beat" and "step" are the same thing; the UI counts steps, the gates speak of beats                                                                    |
| **marker**        | a `// @step <name> [if <expr>]` comment line in a demo's `SOURCE`. It compiles into a capture call at that line and is stripped from the displayed code                                                                                                           |
| **watch / WATCH** | the values recorded at every beat: plain names, or `{name, expr}` entries for derived/drawing values (tone arrays, parents, formatted strings). Everything drawn must come from here                                                                              |
| **trace**         | the recording of one run: title, input, result, displayed code, and the steps (`src/lib/trace/values.ts`). A stored trace on disk is a golden (below)                                                                                                             |
| **plan**          | the presentation contract handed to the player: `code`, `views`, `layout`, `steps` (`src/lib/plan.ts`). The player renders any plan and knows no problem                                                                                                          |
| **golden**        | a stored trace JSON recorded beside a scratch folder during its publish (`<folder>/__golden__/`, deleted with the scratch). It exists so the publish's goldens gate compares the run against a pinned trace; afterwards the database cases are the durable record |

## Drawing

| Term                | Actual meaning                                                                                                                                                                                                                                          |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **view / ViewSpec** | one drawn thing in a plan, with a `kind` and named watch sources. Kinds: `array`, `tree`, `graph`, `grid`, `groups`, `trie`, `queue`, `stack`, `heap`, `linked`, `map`, `scalar`                                                                        |
| **structure kind**  | what the algorithm keeps (`row`, `stack`, `queue`, `map`, `set`, `heap`, `linked`, `tree`, `grid`, `graph`, `groups`, `trie`, `scalar` — `STRUCTURE_KINDS` in `src/lib/demo.ts`), paired with the view kind that draws it in `scripts/generate/menu.ts` |
| **canvas**          | the one primary view drawn large (the thing the code walks over)                                                                                                                                                                                        |
| **panel / rail**    | the auxiliary views under/beside the canvas, at most two panels. `layout` names canvas + panels; anything unnamed is not drawn                                                                                                                          |
| **pointer**         | a named index drawn over array/linked cells (`pointers: [{name, indexSource}]`); `-1` draws it on null / nowhere                                                                                                                                        |
| **tone**            | a cell colour name from the closed set `digit`, `bracket`, `letter`, `hot`, `out`, `pair` (plus empty = neutral). Each tone needs a `.cell--<tone>` CSS rule                                                                                            |
| **identity**        | how a view item keeps its identity across beats: by `slot` (position) or by `value` (the item's own text) — matters for stacks/queues/sets when items move                                                                                              |
| **legend**          | the colour key a plan may show next to the drawing (`plan.legend`, `legendLabel`)                                                                                                                                                                       |

## The problem text

| Term                       | Actual meaning                                                                                                                                                                                                                     |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **problem row**            | the Supabase `problems` row: number, slug, title, difficulty, `content` JSONB (statement/examples/constraints), editorial, published flag. The page's words                                                                        |
| **published / deleted_at** | the two visibility fields every read filters on. Unpublished or soft-deleted = does not exist for the site                                                                                                                         |
| **slug**                   | the URL key (`two-sum-ii-input-array-is-sorted`) and the join key between the DB row and the demo (`getDemo(slug)`)                                                                                                                |
| **content.json (folder)**  | LeetCode's own statement/constraints/difficulty fetched beside a demo, read by the seed scripts (`scripts/seed/rows.ts`). Absent = the row seeds with empty statement fields, never a guess                                        |
| **provenance**             | where a demo's words came from (`src/lib/provenance.ts`): a statement link and/or our own examples. Required on every `DemoSpec`                                                                                                   |
| **pattern**                | a teaching category in `src/demos/patterns.ts` (17 patterns + `BEFORE_THE_PATTERNS`); also the tag a seeded row gets                                                                                                               |
| **registry** (retired)     | formerly `PROBLEMS` in `src/demos/index.ts`, the one literal array of every demo. Deleted with the folders: the database (`approaches`/`traces` by slug) is the registry now, and `scripts/seed/patterns.ts` is the teaching order |

## Quality machinery

| Term                         | Actual meaning                                                                                                                                                                                                                  |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **gate**                     | one of the 12 checks in `scripts/gates-core.ts` (`runGates`): contract, state, pointers, beats, execute, differential, examples, markers, readable, visible, reach, goldens. `npm run gates -- <id>` runs all 12 on one problem |
| **differential gate**        | runs every approach on random valid inputs (`randomValues()`) and compares against the independent reference — catches a solution that only works on its examples                                                               |
| **reference**                | the demo's independent answer (`checkReference`), written separately from the solution on purpose                                                                                                                               |
| **gate-folder**              | the isolated child (`scripts/gate-folder.ts`): empty environment, time limit, bounded output, folder by legacy name or by scratch path. Untrusted/new demo code is gated there, never in a process holding keys                 |
| **the sandbox (in-process)** | `compileProgram`/`runProgram` in `src/lib/trace/` — runs demo source inside bundles at publish time and inside `/api/trace` at request time. Trusted, seed-published source only (`security-policy.md` §4)                      |
| **failure row**              | the on-page message shown when an approach cannot build a plan for an input (layout catches the throw and reports its sentence)                                                                                                 |
| **cache tag**                | `problems` or `problem:<slug>` (`src/lib/problems/queries.ts`); a write expires by tag via `POST /api/admin/revalidate`, not by waiting out `cacheLife("days")`                                                                 |

## Removed concepts (in git history, not in the code)

| Term                         | What it was                                                                                                                                                                                                                                |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **spec path / WalkSpec**     | a compiler that derived views/layout/notes from a model-written data file (`src/lib/spec/`, `scripts/spec/`). No live problem used it; deleted with the LLM pipeline                                                                       |
| **generator / LLM pipeline** | the provider chain, prompts, retries and GitHub workflow that wrote demo folders unattended (`scripts/llm/`, `scripts/generate/pipeline.ts`, `ai-generate.yml`). Deleted; authoring is manual/agent-written folders held to the same gates |
| **facts (LeetCode)**         | parsed signature/examples by problem number (`scripts/leetcode/`), built to feed the spec path. Deleted with it; statement text for seeds comes from `scripts/generate/leetcode.ts` into each folder's `content.json`                      |
