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
