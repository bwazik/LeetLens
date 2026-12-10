# adding-a-problem - LeetLens

How a new LeetCode problem gets onto this site now: **write it in a scratch folder, gate it, publish it to Supabase. Nothing is committed per problem, and no deploy is needed.** There is no generator to lean on and no spec compiler to hide behind; the folder you write is gated exactly as-is, and what passes becomes database rows (statement text, approach sources, stored plans, and a bundled demo module the trace endpoint executes). This file is the shape, the prevents, and the checklists. It replaces the deleted `docs/GENERATOR.md`.

## 1. When you need this guide

| Kind of change                                                    | Use this guide?                                                                                                            |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| A new LeetCode problem                                            | yes, in full                                                                                                               |
| A new approach for an existing problem                            | yes — write the new approach in a scratch copy of the problem's folder (recover it per §2.2), re-publish the whole problem |
| Fixing a beat/note/view in a published problem                    | yes — same flow: recover the folder, fix, re-publish                                                                       |
| Changing shared machinery (`trace/`, `plan.ts`, `player/`, views) | no — that is a code change, not a problem; read `architecture.md` §4–5 and run `npm test`                                  |

## 2. The shape

Location: `.authoring/<camelCaseFolder>/` at the repo root (gitignored, deleted after publishing — §2.6), modelled on the committed fixture `scripts/seed/fixtures/twoSum167/` or the closest published problem's recovered folder. Imports are `../../src/lib/...` plus the folder's own files.

### 2.1 Get the facts first (from LeetCode, never from memory)

Open the problem page and record, verbatim where it matters: number, title, slug URL (`https://leetcode.com/problems/<slug>/`), difficulty, statement paragraphs, constraints, and every worked example's exact input/output. If a value differs from what you remember the problem "usually" says, the page wins. Nothing in this step is written from model memory — that is the first prevent, and the examples gate will catch a remembered-from-nowhere example only if the reference agrees with you, which is exactly the failure this step exists to avoid.

### 2.2 Recover or copy a starting folder

- **New problem:** copy `scripts/seed/fixtures/twoSum167/` into `.authoring/<yourFolder>/`, fix every import depth if needed, then replace everything in it. A copied comment that still names the old problem is a defect.
- **Existing problem:** recover its folder before editing. The published `approaches.source` holds each approach's runnable source text in the database, and git history holds the last committed folders (`git checkout <commit> -- src/demos/<folder>` from before the deletion, into `.authoring/`). Reconstruct `input.ts`/`reference.ts`/`views.ts` from the stored payload (`traces.plan` carries views/layout/fields/watch/notes) — or from history. State which recovery you used in your summary; do not hand-edit database rows to "fix" a problem.

Pick the starting shape by **structure**, not topic. The structure↔view pairing lives in `scripts/generate/menu.ts` (`VIEWS_FOR_STRUCTURE`) and `STRUCTURE_KINDS` in `src/lib/demo.ts` (array+map, two pointers, sliding window, stack, queue/BFS, tree, grid flood, graph/topological, trie, heap, DP table, linked list, union-find — the fixture and `architecture.md` §4 describe the current view kinds).

### 2.3 The files, in the order to write them

1. **`input.ts`** — field parsers for what a visitor types (`DemoField`s): strict about shape, bounded by the picture's limits (state the limit in the error message, the way the fixture's parsers do). Export `randomValues()` generating **within those same bounds**; the differential gate trusts it completely.
2. **`source.ts`** (or per-approach files, as in the fixture) — `SOURCE` (the algorithm, one `// @step name` after each state change worth drawing), `ENTRY`, `WATCH`, `NOTES`. Notes use `{watchedName}` placeholders only; a typed number in a note is a bug waiting for a different input. The source is also the display text — write it to be read.
3. **`reference.ts`** — an independent way to get the answer (brute force is welcome), plus `checkReference` where the raw comparison needs a finer verdict. Written separately from the solution on purpose.
4. **`examples.ts`** — the statement's worked examples as `{input, result}` in field format. These are checked against the reference, independently of your solution.
5. **`views.ts`** (or inline per approach, as in the fixture) — the `ViewSpec[]` and layout (one canvas, at most two panels). Declare each approach's `state` entries (structure → view): new folders must declare them, and the state gate refuses an approach that declares none.
6. **`provenance.ts`** — where the words came from: the statement link (with the LeetCode slug — publishing derives the row's slug from it) and whether examples are LeetCode's or our own.
7. **`index.ts`** — the glue: `build` (parse fields → args → `runProgram` → `toPlan`), `setup` (the same args without building), default approach, summary sentence with the complexity. A second approach is its own file in the folder, exported and imported here. Folder name is camelCase and matches the demo id.
8. **`content.json`** (optional) — LeetCode's statement paragraphs, constraints and difficulty. Publishing fetches and writes it into the scratch folder when absent, so you may omit it; including it pins the fetch.

### 2.4 Gate it before publishing

```bash
npm run publish -- --folder .authoring/<folder> --skip-seed
```

This runs the isolated gate child (empty environment, goldens recorded into `<folder>/__golden__/` for that run): all 12 gates + mutation + lint over the scratch folder. Fix failures in the folder — never in the gates or the fixture — and re-run. A reported "this approach does not draw honestly" is a correct outcome (§3.11).

### 2.5 Publish it

```bash
npm run publish -- --folder .authoring/<folder> --pattern "Two Pointers"
```

On a gate pass this upserts, idempotently by LeetCode number / approach slug: the problem row (statement from `content.json` or a fresh LeetCode fetch, examples from `examples.ts`, editorial untouched/null), each approach + its stored example plans + bundle, the pattern tag, and then regenerates the README problem list **from the database**. Environment: `SUPABASE_URL` (or `NEXT_PUBLIC_SUPABASE_URL`) and `SUPABASE_SERVICE_ROLE_KEY` must be set in your shell — the script reads process env and never prints either.

Publishing needs **no git push and no Vercel deploy**: the new slug renders on demand / after `POST /api/admin/revalidate`. That is the point of the whole arrangement — the site's content now changes by seeding, not by shipping code.

### 2.6 Prove it, then delete the scratch folder

- Open the problem page on a production build (`npm run build && npm start` with real env): every view draws, notes match the values on screen, approaches switch.
- Run one custom input through the page (or `POST /api/trace`): the endpoint executes the published bundle and answers with plans; a refusal sentence is correct behaviour for an input the parser rejects.
- `npm test` and `npm run typecheck` still pass (the scratch folder is inside the repo tree while it exists — typecheck includes it; delete it before final checks if its errors are meant to be gone).
- **Delete `.authoring/<folder>/`** (including its `__golden__/`) once published. It was never committed; the database rows + this repo's history are the record. Say in your summary that the scratch was deleted, or where it was kept if the owner asked.
- Update `docs/ai/roadmap.md` counts if they went stale (it states live counts; the README list is regenerated by publish, this file is not).

## 3. The prevents (what this guide exists to stop)

1. **Never invent the problem from memory.** Statement, examples, constraints and limits come from the LeetCode page (§2.1). A remembered example that disagrees with the page is wrong even if your reference agrees with your memory.
2. **Never make the solution and the reference the same code.** The examples gate checks worked examples against the reference independently of the solution, and the differential gate compares random inputs — both exist because one author's two copies of the same mistake agree perfectly.
3. **Never type a number into a note.** Notes fill `{watched}` placeholders from the run. A note saying "pop the 5" is false on the visitor's next input.
4. **Never leave a watched value undrawn, and never skip the `state` declaration.** If the walk keeps a structure, a view draws it and the approach declares it; if a value is only drawing plumbing (tones, parents, statuses), it is a watch entry named for its view source. An undrawn kept structure is a hole in the picture.
5. **Never blow the beat budget silently.** Default is 5–16 beats on the problem's own examples. A walk whose steps are the point may declare its own ceiling in `ApproachSpec.beats` — with the reason visible in the folder, not smuggled past the contract gate.
6. **Never loosen a gate, edit a golden unread, weaken the fixture tests, or hand-edit published rows to make a check pass.** Fix the scratch folder, re-publish, or report that the approach does not draw honestly. Published payloads are regenerated by publishing, never patched in the database by hand.
7. **Never import another scratch folder, the app, or a fixture from inside your folder** (beyond `../../src/lib/...` and your own files). Copy the _pattern_, not the files at runtime.
8. **Never copy LeetCode's editorial** (or any solution prose) into the folder, the row, or a note. Provenance says where words came from; statement text follows the fetch path in §2.5.
9. **Never put a secret, a key, or an env value in a scratch file, a note, or a commit.** Demos are pure functions of their inputs (`security-policy.md` §4), and the publish child runs with an empty environment for the same reason.
10. **Never commit the scratch folder** (it is gitignored on purpose) and never edit an applied migration to add your problem. Rows go through `publish-problem.ts`; shape changes go through new migration files.
11. **Stop and report instead of forcing it** when: the approach's state cannot be drawn with the existing view kinds; a beat needs a number the run did not record; the examples and your reference disagree and you cannot find which is wrong on the LeetCode page; or the walk needs a beat for every element of an input the picture cannot hold. A reported "does not draw" costs the owner a decision; a forced drawing costs every future reader trust in the trace.

## 4. Checklist before you write

- [ ] I read `coding-standards.md` and `security-policy.md` in this session, and `adding-a-problem.md` in full.
- [ ] I have the LeetCode page's exact statement, constraints, difficulty and worked examples (§2.1) — not my memory of them.
- [ ] I picked the starting folder by structure kind (§2.2: fixture, or the recovered folder of the same problem) and read it whole.
- [ ] I know which pattern teaches this problem (for `--pattern`), or that it belongs before the patterns (no pattern → no tag).
- [ ] I know the picture's limits before writing the parser: what input size still draws legibly.

## 5. Checklist after implementation

- [ ] Publish gates pass on the exact folder that was seeded (`--skip-seed` first, then the real publish), and the recorded goldens were read, not just accepted.
- [ ] The rows landed (problem, approaches, traces, tag as applicable) and the README list was regenerated by the publish.
- [ ] The page was opened on a production build and played through, including one custom input through the Testcase tab.
- [ ] `npm run typecheck`, `npm run lint` and `npm test` pass with the scratch folder **deleted**.
- [ ] `docs/ai/roadmap.md` counts updated if they went stale; the scratch folder deleted and that stated in the summary.
