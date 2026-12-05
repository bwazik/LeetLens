# Testing

```bash
npm test          # vitest, one config, the whole repo
npm run typecheck # tsc --noEmit
npm run lint      # eslint
npm run gates -- 1        # every gate on one problem (id, prefix, or number)
npm run gates -- 394 --json
```

The suite is the app's own tests next to the code they describe, plus the generator's tests beside the scripts. The default environment is `node`, because the trace runner must see the same globals it sees during a build; a component test asks for jsdom itself with `// @vitest-environment jsdom` at the top of the file.

## What the tests are for

- `src/demos/contract.test.tsx` — every plan in the registry, not one demo at a time: one canvas and at most two panels, 5 to 16 beats (or the ceiling an approach declares for itself), a note and a value for every view at every step, every step pointing at a line of the code that ran.
- `src/demos/golden.test.ts` — every approach against its stored trace in `src/demos/__golden__/`. A trace that changes is either a demo that changed on purpose or a bug; the diff says which.
- `src/demos/structure.test.ts` — a folder imports its own files and `lib`, never another folder or the registry, and the player and views never name a problem.
- `src/demos/readme.test.ts` — the README's problem list is generated from the registry, so the front page cannot describe a different repo.
- `src/demos/tones.test.ts` — every tone a plan draws is in `TONES` (`src/lib/plan.ts`) or empty, and each tone has a `.cell--<tone>` rule.
- `src/lib/ai-input.test.ts` — what the AI apply route lets through to the workflow (title, approach ids, pattern).
- `scripts/gate-folder.test.ts` — the isolated gate child returns one result and stops on a shape failure.
- `scripts/llm/llm.test.ts` — the adapters and the chain, the model a reply records, and the token cap per mode.
- `scripts/gates.test.ts` — the twelve gates pass on every real problem, and reject a deliberately wrong one.
- `scripts/generate/*.test.ts` — the generator: the chain, the prompt, the isolated child process, the pipeline, the complaints it writes back.

## What CI runs

`.github/workflows/ci.yml` runs on every push and pull request: `npm ci`, `next typegen` (the `LayoutProps` type is generated, not committed), `tsc --noEmit`, `npm run lint`, then `npm run test:ci`. The `ai-generate` workflow runs `npm run test:ci` before it pushes what the generator wrote.

`test:ci` lists test files in `package.json`; it is not the whole suite. A few generator tests (`scripts/generate/pipeline.test.ts`) write fixture folders into the real `src/demos` and can collide with the tests that read it, so `complaints.test.ts` runs in its own second pass and `pipeline.test.ts` is not in CI (`npm test` runs it locally).

## Regenerating fixtures

Both fixtures are generated from the code, on purpose, and the diff is the review:

```bash
UPDATE_GOLDEN=1 npx vitest run src/demos/golden.test.ts
UPDATE_README=1 npx vitest run src/demos/readme.test.ts
```

`npm run gates:folder -- <folder> --record` writes the trace for a folder that is not in the registry yet.

## The gates

The checks run against one problem: contract, state, pointers, beats, execute, differential, examples, markers, readable, visible, reach, goldens. They are the same gates the generator runs before it is allowed to register a problem, so a generated problem and a hand-written one are held to one standard.

## The spec path suites

All of these are in `test:ci` (`package.json`), so CI runs them. Run one with `npx vitest run <file>`.

- `src/lib/spec/schema.test.ts` — what a valid WalkSpec is, and the enum errors a repair prompt can quote.
- `src/lib/spec/analyze.test.ts` — marker grammar, undeclared names, banned constructs, `draw: false` rules, detail names.
- `src/lib/spec/kinds.test.ts`, `adapters.test.ts`, `tones.test.ts`, `layout.test.ts` — one test file per derived module: kind resolution, the ViewSpec an adapter writes, tone rules, panel grouping.
- `src/lib/spec/notes.test.ts` — notes: what changed, the redundancy rule, titles lowercased mid-sentence.
- `src/lib/spec/detail.test.ts` — `draw: false` and `detail`: schema, analysis errors, and a compile that records a value without drawing it.
- `src/lib/spec/compile.test.ts` — a WalkSpec in, a Plan out, end to end, and each failing stage reports its errors.
- `scripts/spec/conformance.test.ts` — the guard. For every approach in `CONVERSIONS` (`scripts/spec/convert.ts`) and on every example input: each legacy view's values equal the derived values at every step (pointers as the cell they hit, tone rows), and titles, hints, emphasis, legend, quote, panel grouping and canvas equal legacy's. It also asserts the numbers a note states (#84 height, width, area; #11 area) equal legacy's. Note text is not compared word for word, because derived notes differ on purpose. It also checks that each of the five problems' approaches is either converted or listed in `NOT_CONVERTED` with a reason.
- `scripts/spec/context-audit.test.ts` — the conversion scoreboard: which legacy approaches pass a `context`, and whether the spec path covers each key (a derived tone rule, the opt-in `clamp`, or a computed watch). A key nothing covers keeps its problem legacy. `npm run audit:context` prints it.

**The rule.** A problem converted from legacy ships with its row in `CONVERSIONS` (or an entry in `NOT_CONVERTED` with the reason). The conformance loop then covers it with no new test code, and the test must pass on every input. A new spec problem has no legacy plan to compare with, so it ships with its own compile test and passes the existing gates (`npm run gates`). `src/demos/contract.test.tsx` is not in `test:ci`, so run it with `npm test` before landing. Never loosen the conformance check, edit a golden or change a legacy file to make a conversion pass: fix the spec, or report that the approach does not convert.

**Adding a test file.** Append it to the first `vitest run` list in `package.json` `test:ci`, or CI will not run it. The list is not the whole suite, so `npm test` runs more than CI does.

**How CI is wired for these.** `ci.yml` is one job: `npm ci`, `next typegen`, `tsc --noEmit`, lint, `npm run test:ci`, then a compile-only `next build`. Nothing in the spec path needs a network or a key. A red CI on any of these suites is a real failure to report, not a reason to skip a test.
