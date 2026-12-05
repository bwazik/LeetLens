# Architecture

The app is a Next.js App Router project on Vercel, with Supabase Postgres behind it. Every read and write happens on the server; the browser receives HTML and the finished data a page needs, never a key.

## Layers

```
src/app/          routes: pages, the admin, the revalidate route, the AI panel's routes
src/lib/problems/ the only reader of the problems table (cached, tagged)
src/lib/supabase/ the service_role client (server-only)
src/lib/trace/    runs a demo's source and records every beat
src/lib/plan.ts   turns a recording into the plan the player replays
src/player/       the player: one plan in, a stepper out
src/components/   the views the player draws, plus the site chrome
src/demos/        one folder per problem: source, views, examples, provenance
```

The rule that keeps this from drifting: `src/player` and `src/components` never name a problem. They draw whatever plan they are given. A problem's name lives only in its own folder and in the registry, and a test holds that line.

## Reading a problem

`src/lib/problems/queries.ts` has two `"use cache"` functions:

- `listProblemSlugs()` — the slugs the router may build, tagged `problems`.
- `getProblem(slug)` — one published, undeleted row with its tags, tagged `problems` and `problem:<slug>`.

Both use `cacheLife("days")`, which is the floor, not the plan: the tag is what keeps a page honest. `generateStaticParams` reads the slugs, so publishing a row publishes a page, and the build prints those pages as static.

The page itself holds no dynamic API. That is what lets a problem page be prerendered, and it is why the admin lives behind its own session check instead of a cookie read on the public side.

## Writing, and the cache

The admin writes with the same service_role client, on the server, behind a signed session cookie. After a write it calls `POST /api/admin/revalidate`, which runs `revalidateTag("problems", "max")`: every entry carrying the tag expires and the next request rebuilds the page from the database. No deploy, no restart.

`updateTag` is the server-action form of the same idea; inside a route handler Next 16 throws, so the route uses `revalidateTag`.

## From source to a drawn step

A demo folder holds TypeScript source with `// @step` markers. `src/lib/trace` runs that source in a sandbox, records one beat per marker with the state it saw, and `toPlan` turns the recording into a plan: `code`, `views`, `layout`, and `steps`. The player is a pure function of that plan, so the same plan renders in a test, in a build, and in the browser.

Nothing in the plan is computed in the browser: the demo's plan is built on the server and handed to the client component as data.

## Two paths to a plan: legacy and spec

A newcomer gets this wrong first, so read it twice. There are two ways a plan is made. They share everything from the plan onward.

```
LEGACY (frozen, 42 problems)           SPEC (new problems, built up to the plan)
src/demos/<folder>/                    facts.json  (scripts/leetcode: facts, codec, slugs, manual)
  hand-written SOURCE, WATCH, NOTES,     |  signature, constraints, example inputs and answers
  VIEWS, LAYOUT, input parser            v
  -> ApproachSpec (src/lib/demo.ts)    WalkSpec  (src/lib/spec/schema.ts)
        |                                |  code with // @step markers + the variables worth drawing
        |                                v
        |                              derived layer (src/lib/spec/*): analyze, kinds, adapters,
        |                                layout, tones, events, notes, compile
        v                                v
   src/lib/trace runProgram  ------>  src/lib/trace runProgram   (the same runner, unchanged)
        v                                v
   toPlan (src/lib/plan.ts)  ------>  toPlan                     (the same Plan type)
        \________________________________/
                         v
                src/player (the Player draws any Plan)
```

**Where they diverge.** Who writes the views, layout, notes and input handling. Legacy: a person, by hand, per folder. Spec: the model writes one WalkSpec, and code derives everything else from it and from the facts. The model never writes a view, a layout, a tone or a number in a note.

**Where they meet.** At `runProgram` and `toPlan`. `compile.ts` calls `runProgram` twice (once to record every name the spec mentions so a kind can be resolved, once with the adapters' watch entries) and then `toPlan`. The Player, the contract test and the goldens cannot tell which path made a plan.

**Modules and what each owns (spec path).**

| Module                        | Owns                                                                                 |
| ----------------------------- | ------------------------------------------------------------------------------------ |
| `schema.ts`                   | the one definition of a valid WalkSpec, ProblemSpec, DraftBundle and Facts           |
| `analyze.ts`                  | checks on `code`: markers, declared names, banned constructs, watch and detail names |
| `kinds.ts`                    | which view kind a watched value gets, from what the run recorded                     |
| `adapters.ts`                 | per kind: the watch entries that record a value and the ViewSpec that draws it       |
| `layout.ts`                   | canvas and panels (one structure plus its scalars share a panel)                     |
| `tones.ts`                    | named tone rules (compiler-owned; the model picks a name, never a tone)              |
| `events.ts`, `notes.ts`       | what changed between two snapshots, then the sentences (see DECISIONS_M4.md)         |
| `compile.ts`                  | the whole pipeline from a WalkSpec and an input to a Plan                            |
| `scripts/spec/convert.ts`     | legacy approach to WalkSpec, by a hand-written table per approach (test use only)    |
| `scripts/spec/conformance.ts` | compares a converted plan with its legacy plan (see TESTING.md)                      |

**What exists and what does not yet.** Built: facts by number (M3) and everything in the table above (M4). Not built: `specToDemo` (a DemoSpec from a WalkSpec, plus the derived input parser and the generated problem index), which is M5, and the generator's spec mode and model draft stage, which is M6. Until then a compiled spec produces a Plan but is not on the site, and `scripts/generate` still writes legacy-style folders.

**DemoSpec / ApproachSpec** (`src/lib/demo.ts`) is what the registry, the gates and the site consume: fields for editable input, and per approach `setup` (arguments) and `build` (a Plan). Legacy folders write one by hand. The spec path will produce one through `specToDemo`.

Legacy is frozen. It is converted only when touched, and bulk conversion is a gated M8 item. The 42 legacy plans are the reference the conformance tests compare against.
