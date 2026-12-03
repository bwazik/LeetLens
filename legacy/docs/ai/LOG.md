# LOG

Oldest first. One entry per session: what changed, what is left, what went wrong.
Append; never rewrite history (rule 4 in `AGENTS.md`).

## 2026-12-02 - session 1

**Built**

- Vite 8 + React 19 + TypeScript + Tailwind 4 + Motion 14 project, exact pins,
  committed lockfile, eslint/prettier/editorconfig/env example.
- `src/lib/trace.ts`: recorder with tagged values, `WeakMap` ids, cycle and depth
  guards, `{placeholder}` note filling.
- `src/lib/plan.ts`: the plan contract, `toPlan`, `changedSources`.
- `src/lib/motion.ts`: one place that decides springs, staggering, reduced
  motion and the snap-on-jump case.
- Views: `ArrayView` (travelling pointer), `StackView` (animated push/pop,
  travelling top ring), `ScalarCard` (change pulse), `Pulse`.
- `ViewSpecRenderer`: view kind -> component, no problem names.
- `Player` + `Controls`: code panel, scrubber, counter, previous/next/auto/reset,
  speed, keyboard, mobile stacking.
- States: loading (real, via `lazy`), empty, error + `ErrorBoundary`.
- Demo: `decodeString394.ts`, 25 steps, five views.
- Tests: 16 (plan correctness and contract, change detection, player controls).
- Docs: `AGENTS.md`, pointer files, `README.md`, `docs/ai/*`, three screenshots.

**Verified**

- `npm run check` passes.
- Pointer travel measured in the browser: 754.6px -> 792.6px over four sampled
  frames (one cell, spring, no jump).
- No console errors or warnings in dev, light or dark, desktop or 390px.
- No horizontal overflow at 390px.

**Problems met and fixed**

- Motion 14 throws on three keyframes with a spring; the scalar pulse moved to a
  tween (`DECISIONS.md`).
- The array pointer was positioned against the viewport because its flex parent
  was not positioned; fixed with `.cell-slot`, and centring moved from
  `translateX(-50%)` to flex because Motion owns `transform`.
- react-hooks v7 rejects `setState` in an effect; playback end is derived now.
- Array cells shrank under flex, so the pointer drifted; cells are `flex: none`
  and the row scrolls instead.

**Left**

- Second problem file (Stage 4 in `ROADMAP.md`) - the real test of the
  abstraction.
- Validator, worker sandbox, LLM plan generation, caching: deliberately out.

## 2026-12-02 - session 2 (redesign after owner feedback)

**Feedback**: the first version read as a grey dashboard, the code panel ate half
the screen, no colour meaning, too many steps.

**Changed**

- Dark is now the default theme; cyan accent (`#22d3ee`), token tones amber /
  blue / green, with a legend under the input row.
- Layout: drawing first and full width, labelled regions with type hints
  (`CURRNUM int`, `INTSTACK numbers`, `STRSTACK strings`), big scalar card.
- Note bar full width with measured values highlighted; step counter `7 / 11`
  in the header.
- Glowing cyan Next; Previous / Auto-play / Reset secondary.
- Source panel collapsed by default, opens to a C# mirror of the solution; the
  mirror line of the current step is highlighted via `// @js:<n>` markers.
- Steps coarsened from 25 to 11: one beat per meaningful action.
- Tests updated (17 now), including one that every step has a C# mirror line.

**Verified**: `npm run check` clean; dark, light and 390px screenshots retaken
and inspected; accent computed as `rgb(34, 211, 238)`, all three tones present,
legend 3 entries, both stacks non-empty at step 7.

## 2026-12-02 - session 3 (second problem: 167 two pointers)

**Request**: a second demo on an array with two pointers, and a minimal way to
switch problems on the page.

**Changed**

- `src/demos/twoSum167.ts`: `[1, 3, 5, 8, 11, 15]`, target 19. Eleven beats:
  start at both ends, then compare and move one pointer, four times, then found
  and return. Both pointers labelled `l` and `r` on the array, sum and target as
  scalar cards, answer as `int[]`.
- `ArrayView` takes `pointers: Array<{ name, index }>` instead of one `pointer`;
  each label travels on its own `layoutId` and labels sharing a cell sit side by
  side. `cell--out` fades cells the window has moved past.
- `Plan.quote` (default true) so a numeric input is not shown in string quotes.
- `DemoPlayer` gained a two-chip problem switcher; both plans are still plain
  data files.
- 10 new tests (27 now): answers, step count, one pointer per step, sum equals
  the two cells under the pointers, both labels rendered, C# mirror coverage.

**Verified**: `npm run check` clean; dark and light screenshots at step 7 of 11
(`l` on 5, `r` on 11, sum 20, target 19); pointer labels 8px wide and 92px
apart, no overlap; no console errors.

## 2026-12-02 - session 4 (editable input, stack wells, canvas + rail)

**Feedback**: the input should be editable like the reference GIF; the stacks
read as pills, not stacks; too much on screen at once.

**Changed**

- `InputBar` + `useLivePlan`: typing re-runs the solution after a 250ms pause and
  rebuilds the steps. Caps per demo (input length, steps, repeat count, decoded
  size, number count) and readable errors; a failed build keeps the last good
  drawing on screen.
- `StackView` is a well now: fixed width, tall floor, full-width bars, marked top
  bar, centred `empty`, spring push/pop. Both wells are equal width; on narrow
  screens each fills its panel.
- Layout rule: `plan.layout = { canvas, rail }`. 394 draws the string as the
  canvas and the two stacks plus the scalars as two rail panels; 167 draws the
  array with `l` and `r` as the canvas and sum/target/answer as one rail panel.
  A view that is not placed is not drawn.
- 24 new tests (51 now): input validation and caps, live re-tracing, last good
  plan kept, keyboard untouched while typing, layout contract, stack well.

**Verified**: `npm run check` clean; six screenshots inspected (394 and 167,
dark, light with C# open, 390px); wells measured 208x212 with 186px bars on
desktop and 308 wide on mobile, equal in both cases; canvas first in document
order; no console errors.

## 2026-12-02 - session 5 (third shape: tree + queue, 102)

**Request**: a tree or graph problem; tree chosen, 102 level order.

**Changed**

- `TreeView`: nodes from five measured arrays (values, left, right, status,
  root), laid out from the shape only (in-order x, depth y) so nodes never move
  during a run; statuses colour unvisited / queued / visited / current.
- `QueueView`: a horizontal well, `front` and `back` ends, front item in accent,
  items entering at the back and leaving at the front.
- `src/demos/tree102.ts`: a real node graph from `[3, 9, 20, null, null, 15, 7]`,
  the object BFS, 12 beats (push root, pop, push children, close level, done).
  Queue items carry stable ids so a dequeue leaves at the front.
- Typed input takes a level-order array with nulls, capped at 15 values, with
  messages for a null root, a non-number, and a value with no parent.
- 13 new tests (64 now): answers, step count, no node queued twice, no
  overlapping nodes, queue ends and front marker, input validation, C# mirror.

**Verified**: `npm run check` clean; dark, light (C# open on line 13) and 390px
screenshots inspected; node boxes 46x46, zero pairwise overlaps, four edges;
queue reads `15 | 7` with front/back labels; tree fits the 390px canvas after
scaling (44px nodes); no console errors.

## 2026-12-02 - session 6 (one source string, golden trace, browser smoke test)

**Changed**

- `src/lib/trace.ts`: `runProgram({ title, input, source, entry, args, watch,
notes })` runs one source string. A `// @step <name>` line becomes
  `__hit(name, {vars})` at that spot and is dropped from the displayed text; the
  beat's line is read off the text (nearest statement above the marker at the
  marker's own indentation or shallower); watched names are read through thunks
  in a try/catch, so a name out of scope records `undefined` instead of throwing.
  `TRACE_SCHEMA` versions the stored trace shape.
- `src/demos/decodeString394.ts`: `CODE` and `L()` are gone. One `SOURCE` string,
  a `WATCH` list, a `NOTES` map, same 11 beats, same notes. Input caps are now
  checked before the run (`outputLength` works the decoded size out from the
  encoding) instead of throwing from inside the algorithm, so the displayed code
  carries no guard clauses. `pushedNum`/`pushedStr` are real locals now, so the
  note placeholders come from the watch list rather than per-beat extras.
- C# panel rewritten to mirror the new source line for line (chars, tones,
  pushedNum, pushedStr, piece added); its `@js` markers point at displayed lines.
  The panel itself is untouched, per instruction.
- `src/player/Player.tsx`: a line with no `@js` marker is its own line, so a plan
  without a display still highlights the executed line.
- Tests: `src/lib/trace.test.ts` (6), a beat-line drift test and source/display
  equality test in `decodeString394.test.ts`, and `src/demos/golden.test.ts` over
  `__golden__/decodeString394.trace.json`.
- `e2e/smoke.spec.ts` + `playwright.config.ts`: all three demos, every step
  forward and back, in Chromium against the dev server; any console error,
  console warning or page error fails. `npm run e2e`, and `npm run check` runs it.
- Dependencies: `@playwright/test` 1.65.2 and `@types/node` 26.6.11 (types only,
  for `node:fs` in the golden test), both pinned exactly.
- Docs: CONTRACT (source and beats), ARCHITECTURE (path and "one artifact"),
  DECISIONS (four entries), TESTING, ROADMAP (stage 6), README.

**Verified**

- `npm run check`: 11 test files, 74 tests, build 499ms, 3 browser tests, exit 0.
- 394 at step 6, dark, 1280x900: pixel-identical to the same shot taken from the
  previous commit (bbox None, 0 differing pixels), so the drawing did not move.
- The C# panel highlights `curStr = "";` on the open beat before and after; only
  its line number changed (15 -> 19), because the C# grew by four mirror lines.
- The smoke test's console listeners were checked against an injected warning and
  an injected page error before being trusted.

**Problems met and fixed**

- `continue;` was the nearest line above the letters marker, so the highlight
  landed on a statement that did not run. Fixed by the indentation rule: a beat
  takes the nearest line at its own indentation or shallower.
- Vite 8's command lock survived Playwright's SIGKILL, so a second `npm run e2e`
  refused to start. Fixed with `gracefulShutdown: { signal: "SIGTERM" }`.
- `DECISIONS.md` passed 150 lines. It is append-only by design; split it by month
  when it next grows.

## 2026-12-02 - session 7 (167 moved to one source string)

**Changed**

- `src/lib/trace.ts`: a marker's display line is baked into its `__hit` call, so
  a marker name may repeat; `WATCH` entries may be `{ name, expr }`, evaluated
  in the algorithm's scope, and a derived array is adopted so it keeps its id;
  a marker inside an `else` branch takes the `if` that chose it; `format`
  renders the returned value.
- `src/demos/twoSum167.ts`: `CODE`, `L()` and the per-beat `vars` are gone. One
  `SOURCE` string (the same 17 lines), `WATCH` (numbers, l, r, sum, target, plus
  derived window/answer/a/b/i1/i2/side), `NOTES` with the same sentences. The
  C# panel is untouched; its `@js` mirrors still point at the same statements.
- Golden trace for 167 (`__golden__/twoSum167.trace.json`), the golden test now
  runs over both demos, `twoSum167.trace.test.ts` is the drift guard, and the
  smoke test asserts exactly one highlighted line for 167 too.

**Verified**

- `npm run check`: 12 test files, 81 tests, build 486ms, 3 browser tests.
- Step-by-step old-vs-new screenshots of 167, dark, 1280x900: notes and cards
  identical at 10 of 11 steps. The `found` beat now shows the answer card as
  `[4, 5]` instead of `[]`; the C# highlight moved on the start beat (3 -> 4),
  the comparison beats (6 -> 10, the line that decided) and the return beat
  (8 -> 7), because the statements the old numbers pointed at no longer exist.
- 394 is unchanged: its golden trace regenerated byte for byte.

**Problems met and fixed**

- The first `statementAbove` rule picked `l = l + 1;` for the `else` branch's
  comparison, a statement that did not run. Fixed by treating `} else {` as a
  decision point: the branch's line is the `if` above it.
- The answer expression without the `sum === target` guard lit up two beats
  early (at the `move-l` that creates the pair). The guard restores the old
  timing everywhere except a target of 0.

## 2026-12-02 - session 8 (102 moved to one source string)

**Changed**

- `src/lib/trace.ts`: a marker may carry a condition (`// @step name if <expr>`);
  `context` injects values into the compiled scope; a `{ name, expr }` watch
  entry is compiled as a function of the beat; `format` renders the returned
  value. The adoption rule no longer empties an array handed back unchanged.
- `src/demos/tree102.ts`: `CODE`, `L()` and the per-beat `vars` are gone. One
  `SOURCE` string (the same 20 displayed lines), `STATUS` as a derived expression
  over `queue`, `levels`, `level` and node identity, `WATCH`, and `NOTES` with the
  same sentences. The C# panel is untouched.
- Golden trace for 102, `tree102.trace.test.ts` as its drift guard, the golden
  test now over all three demos, and the smoke test asserts exactly one
  highlighted line for 102 too.

**Verified**

- `npm run check`: 13 test files, 90 tests, build 461ms, 3 browser tests.
- Old vs new in the browser, dark, 1280x900, code panel open, all 12 steps: the
  tree, the queue, the level array and the note are identical at every step (the
  canvas HTML has the same length at every step, the cards and notes match). The
  only difference is the highlighted C# line on three beats: push-root 4+5 -> 6,
  pop 9 -> 10, done 20 -> 8.
- 394 and 167 are unchanged: their golden traces regenerated byte for byte.

**Problems met and fixed**

- The first browser comparison showed an empty tree from the second step on. The
  cause was the adoption rule: 102 watches the flat arrays straight from
  `context`, so the expression handed back the same array at every beat, and
  "empty it, then refill from the new value" emptied the only copy there was.
  Fixed by returning a same-object array untouched, with two tests in
  `src/lib/trace.test.ts`. The per-beat state diff had missed it because it
  compared status, queue and level, not the arrays the tree draws.

**Added after the report, for the walkthrough**

- `src/demos/display.test.ts` pins each demo's C# listing against
  `__golden__/<demo>.display.txt`, line for line, failing with the demo id and
  the line number. Nothing checked the panel before this, so a one-character
  edit to the C# text passed every test.
- `npm run check`: 14 test files, 93 tests, 3 browser tests.

## 2026-12-02 - two approaches per problem, and the tree the files wanted

Stage 9. The same stage did two things that had to happen together: the files
moved into the shape they should have had, and the shape gained a second
dimension (an approach), because doing them one after the other would have meant
moving every file twice.

**The tree now**

```
src/lib/        plan.ts, demo.ts (types), use-live-plan.ts, motion.ts, trace/
src/styles/     tokens, components, input, layout, views, player, motion
src/player/     Player, Controls
src/components/ InputBar, ViewSpecRenderer, states/, views/
src/shell/      VisualizerShell (the page), ApproachRow
src/demos/      index.ts (the registry), contract/golden/display/structure/
                typed-input tests, __golden__/, and one folder per problem
src/demos/decodeString394/  input.ts, stack.ts, count-build.ts, index.ts
src/demos/twoSum167/        input.ts, two-pointers.ts, brute-force.ts, index.ts
src/demos/tree102/          source.ts, display.ts, input.ts, views.ts, index.ts
```

- `src/index.css` (933 lines) became seven files under `src/styles/`, split at
  the section comments, each wrapped in the same `@layer components` block. The
  built CSS is identical except one rule: Tailwind emits its `::placeholder`
  compatibility block for browsers without `contain-intrinsic-size` as soon as
  the stylesheet is composed from more than one import. Nothing on screen moves
  in a current browser; the rule only changes the fallback placeholder colour in
  pre-2023 browsers.
- `src/lib/trace.ts` (534) became `src/lib/trace/{values,run,index}.ts`.
- `src/lib/demo.ts` split into the types (`demo.ts`) and the hook
  (`use-live-plan.ts`).
- `DemoPlayer.tsx` became `src/shell/VisualizerShell.tsx`; `DemoSurface` became
  `ProblemSurface`; `input.test.tsx` became `shell.test.tsx`; `layout.test.tsx`
  became `contract.test.tsx`; each demo's tests moved into its own folder.
- The moment-of-the-build names are gone: nothing is called a "demo player" or a
  "demo surface" any more, because the shell draws problems, not demos.

**Approaches**

- `DemoSpec.approaches[]` + `defaultApproach`; `ApproachSpec` carries the label,
  the one-sentence summary and the build function.
- 167 gained `brute-force` (every pair, 16 beats on the default input, no sort
  used) beside `two-pointers` (11 beats).
- 394 gained `count-build` (count the size from the right, fill a buffer of that
  size from the left, no stack, 10 beats) beside `stack` (11 beats).
- 102 stays single-approach, so it draws no chip row at all.
- Switching rebuilds at once, remounts the player (step 1, paused) and keeps the
  typed input. The line under the chips states the beat count of the run on
  screen, so it cannot describe a different run.
- Goldens are per approach now: `__golden__/<problem id>.<approach id>.trace.json`
  and `.display.txt`. The three existing files regenerated byte for byte.

**Checked, not assumed**

- old build vs new build, every step of the three existing solutions (34 steps):
  the counter, the note, the active C# line, the canvas text and the canvas
  markup are identical, and the player section is pixel-identical. The chip row
  is the only addition: every box below the input bar keeps its size and moves
  down by exactly 67.89px (the row plus one gap), and 102 does not move at all.
- `npm run check`: typecheck, lint, 156 tests in 18 files, build, 5 browser tests.
- The suite grew from 93 to 156 tests and from 3 to 5 browser tests; nothing was
  deleted or weakened, and the beat bound moved from 10-12 to 5-16 per approach.

**Problems met and fixed**

- The first stylesheet split was unbalanced (the `@layer components {` line was
  counted twice), which broke the build; the split is now driven by brace depth
  with comments stripped.
- 394's buffer overflowed its rail panel and scrolled sideways, so ten of its
  fourteen cells were visible. `.row` now wraps, which changes nothing for any
  view that already fit.

## 2026-12-02 - the listing can be edited, and says it is not saved

**Built**

- `src/components/ListingPanel.tsx` (169): the bar (toggle, scratch marker,
  edit/copy/reset) and the lines. The panel moved out of `Player.tsx`, which is
  now 234 lines, down from 260.
- `src/lib/listing.ts` (49): `quote`, `toFilePayload`, `diffMask`,
  `lostMarkers` - the copy, the diff and the marker warning, with no React in
  them.
- `Plan.display.declaration`: the line each demo file opens its own array
  literal with, set in the five approaches.
- The edit is held in `VisualizerShell`'s `ProblemSurface`, keyed by the listing
  it was typed over, so a rebuild keeps it and another approach drops it.
- Styles for the bar, the marker, the warning, the changed line, the diff dot
  and the inline field, in `src/styles/player.css` (79 lines).

**The rules, as built**

- Editing is in place behind the toggle; line numbers and the current-step
  highlight stay.
- `scratch, not saved, a reload loses it` sits in the bar for as long as any line
  differs, outside the toggle, so closing the panel does not hide it, and it
  carries the count (`1 line changed`).
- Changed lines: red gutter and tint on the line, a dot after its text.
- Copy writes the file's literal; reset returns the committed listing; typing a
  line back ends the scratch state by itself.
- Nothing is written, stored or fetched. A reload loses the edit, and the marker
  says so.

**Checked, not assumed**

- Untouched state, all five approaches, every step (60 steps): the player section
  is pixel-identical to HEAD, and the console is silent. The open panel differs
  only by the three chips the bar gained.
- `src/lib/listing.test.ts` compares the copy to the real file for every
  approach: it locates the one file whose `const CSHARP = [...]` parses to the
  same lines and requires byte equality. All five pass, so the quote rule holds
  on the actual text and not just on examples.
- `npm run check`: typecheck, lint, 180 tests in 20 files, build, 6 browser tests
  (the new one reads the real clipboard).
- Three screenshots inspected: untouched, edited, after reset.

**Problems met and fixed**

- The first cut underlined every editable line to the panel's right edge, which
  read as a form rather than a listing; `field-sizing: content` now keeps the
  underline on the line. The diff dot moved from the far right to just after the
  text for the same reason.
- `quote()` puts a tie between double and single quotes on double, as Prettier
  does; two of my first expectations were wrong, not the function. The tests now
  state the tie rule.

## 2026-12-02 - the gates, and the line a beat highlights

**Built**

- `src/lib/trace/markers.ts` (new): a tokeniser and `scanStatements`, which
  returns for every line whether a statement starts there, which brace block it
  is in and which statement is its parent. `statementBefore(scan, index)` is the
  last statement that starts in the marker's own block or an ancestor. The old
  indentation heuristics (`BRACE_ONLY`, `BARE_ELSE`, `statementAbove`) are gone.
- `run.ts`: `compileProgram(opts)` builds the runner without calling it, and
  `runProgram` compiles and runs. `RunOptions.maxSteps` caps the beats: past it,
  `the run passed the step ceiling of N beats, so it is not drawable`.
- `src/lib/demo.ts`: `RunSetup` (`args`, `context`, `format`) and `RunSpec`
  (`source`, `entry`, `watch`, `notes`); every approach now carries `setup` and
  `run` next to `build`. `DemoSpec.randomValues` and `DemoSpec.checkReference`
  are optional and all three problems set both.
- `reference.ts` per problem: 394's `decode`, 167's `hasPair` (checks the range,
  the order, the sum and empty-versus-exists), 102's `levelOrder` plus a
  comparison of the rendered answer.
- `randomValues` per problem, built from the same bounds `input.ts` enforces:
  394 two to five pieces with one to three repeats, 167 two to six non-decreasing
  numbers with a real pair about six times in ten, 102 one to eight nodes.
- `scripts/sandbox.ts`: `runInSandbox` runs a compiled source in `node:vm` with a
  timeout and a beat ceiling, and turns a timeout into a sentence.
- `scripts/gates-core.ts`: the five gates - `contract`, `execute`,
  `differential`, `markers`, `goldens` - plus `expectedMarkerLine`, which asks
  the TypeScript parser where a marker's statement starts.
- `scripts/gates.mjs` (`npm run gates -- <problem> [--json]`): loads the registry
  through Vite's SSR loader, so the gates see the same modules the app sees;
  matches by id, first segment or label; prints one line per gate and exits 0, 1
  or 2.
- `scripts/gates.test.ts`: 19 tests.

**Checked, not assumed**

- All three problems, five gates each: 394 (13 markers, 24 differential runs),
  167 (13 markers, 24 runs), 102 (5 markers, 12 runs). Verbatim:
  `5 gates, 5 passed, 0 failed`, three times, exit 0. `-- 999` prints the known
  problems and exits 2.
- Eleven wrong variants rejected, each by the gate that owns the mistake: a lost
  shift and a wrong digit in 394 (execute, differential and goldens), a skipped
  push in count-build, an off-by-one pointer in 167, an inverted comparison in
  both approaches, a wrong return, a level order swapped in 102.
- The marker gate and the parser agree on all 31 markers, and no golden moved
  when the indentation rule was replaced - so the rule changed and the drawings
  did not.
- `npm run check`: typecheck, lint, 199 tests in 21 files, build, 6 browser tests.

**Problems met and fixed**

- The first "wrong digit" variant was not wrong. `curNum * 10 + Number(ch)` and
  `curNum + Number(ch)` agree on every single-digit repeat, so with repeats of
  one to three the mutant was equivalent and no gate could catch it. That was a
  hole in the generator, not in the gates: repeats now go up to twelve, and a
  two-digit repeat makes the lost shift visible.
- One mutant named a line the brute force does not contain: it compares a local
  `sum`, not `numbers[i] + numbers[j]`. The mutant now rewrites the real line.
- The endless-loop test expected the wall clock and got the step ceiling: the
  loop it broke beats on every pass, so 500 beats arrived before 300 ms. Both
  ends are now tested on purpose - a loop with no beat in it stops at the clock,
  a loop that beats forever stops at the ceiling.
- eslint's `preserve-caught-error` refused the two throws in `sandbox.ts` that
  rebuild an error without its cause; both now carry `{ cause }`.
- Two of my own test expectations were wrong before the code was: the 167 range
  check and the "empty versus exists" case, which the reference states and the
  source does not have to.

**Written down, not built**

`DECISIONS.md` gained the parser rule for beat lines, the sandbox with its two
limits, the 5-16 beat bound as policy with where it breaks (tabulation DP,
backtracking) and the real answer (chapters or step-over), recursion needing
frames and probably a sixth view, the statement hash rule, and the trust
boundary between what a model drafts and what a person decides.

## 2026-12-02 - a plan is built on request, in a worker

**Built**

- Nothing is built at import. The five approach files and the three problem
  files no longer export a module-level `plan`; a caller asks for one.
- `src/lib/trace/run.ts`: `DEFAULT_MAX_STEPS` (5000) when a caller does not set a
  ceiling, and `compileCount()`, so "nothing ran at import" is a number a test
  can read rather than a claim.
- `src/lib/use-live-plan.ts`: a build is a request (`PlanRequest`) that returns a
  promise; `plan` is null until the first one lands; a ticket per request drops a
  stale answer instead of letting a slow run overwrite a newer one; the first
  build is immediate and typing still waits a beat.
- `src/shell/plan-worker.ts`: the worker owns the registry and builds
  `approach.build(values)` on request.
- `src/shell/plan-source.ts`: the page side - one worker, one request in flight,
  a 4 s wall clock that terminates it, and an in-place fallback where there is no
  `Worker` (jsdom, node).
- `src/shell/VisualizerShell.tsx`: the loading state while the first plan is out;
  `src/App.tsx` boots the worker while the shell chunk is still loading.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 202 tests in 23 files, build, 6 browser tests.
- Built app, three loads each: first canvas 420/383/372 ms before, 413/403/400 ms
  after. One `plan-worker` request in the new build, none in the old, and a live
  worker target in the browser (not a fake one on the main thread).
- All 60 steps of the five approaches and all five open listings: pixel-identical
  to the previous build, console silent.
- `src/demos/lazy.test.ts` compiles nothing on import and exactly one source on
  one build.

**Problems met and fixed**

- The shell tests all assumed a plan exists at first paint. They now open the
  shell, flush twice (the request, then the render it causes) and type as before;
  twelve tests became async and none changed what they assert.
- A worker cannot be handed a function, which is what `build` and `format` are.
  Rather than serialise closures, the worker owns the registry and receives ids:
  fewer moving parts, and it closes the door on code flowing into the page.
- The first cut let a slower build land after a newer one. Each request now
  carries a ticket and only the newest may set state.

## 2026-12-02 - ids come from the tracer, at the slot

**Built**

- `src/lib/trace/values.ts`: `Recorder.tag` takes the path a value sits at, and a
  container's `id` is that path - `chars`, `board.2`, `seen.0` - assigned when
  the value is recorded. The `WeakMap` and its counter are gone.
- `src/lib/trace/run.ts`: the `adopted` map is gone with it. It existed to keep
  one id for an array rebuilt each beat, by emptying the previous array and
  pushing the new values in - the recorder writing into a value the solution
  owns. Now the slot keeps the id, so the runner keeps nothing between beats.
- `TRACE_SCHEMA` 1 -> 2 and all ten goldens regenerated.

**Checked, not assumed**

- The golden diff is ids and the schema number, nothing else: every changed line
  matches `"id"` or `"schema"`.
- All 60 steps of the five approaches and all five open listings are
  pixel-identical to the build before the lazy/worker change, so neither this
  nor that moved a drawing.
- New tests: the id is the slot at every depth, two slots with equal values get
  different ids, and a second run of the same source produces the same steps
  byte for byte.
- `npm run check`: typecheck, lint, 205 tests in 23 files, build, 6 browser tests.

**Problems met and fixed**

- My first version of the depth test watched a name the source also declares as
  a parameter, so it read the parameter and saw one item. The test was wrong,
  not the recorder; the context value has its own name now.

## 2026-12-02 - the shapes are versioned and checked, and every problem says where it came from

**Built**

- `src/lib/schema.ts`: `PLAN_SCHEMA` (1) and `TRACE_SCHEMA` (2) as zod schemas
  beside the types, with `parsePlan` and `parseTrace` that throw a sentence naming
  the field. `PlanRequestSchema` covers what a page may post to the worker.
- `Plan` gains `schema`, set from `PLAN_SCHEMA` in `toPlan`.
- Checked at three boundaries: the plan on arrival from the worker (and from the
  in-place fallback), the request on arrival in the worker, and a stored golden
  before it is compared.
- `src/lib/provenance.ts` and one `provenance.ts` per problem: statement link,
  hash only if fetched and read, `examples: "written here"`, one entry per
  approach, the C# mirror sentence, the date the gates passed. `DemoSpec` requires
  it, so a new problem cannot arrive without one.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 223 tests in 25 files, build, 6 browser tests.
- Every step of all five approaches and all five open listings: still
  pixel-identical, console silent; the worker still builds the plans in the
  browser (one worker target, no main-thread run).
- Bundle, measured: entry chunk 69.6 kB gzip before zod, 97.6 with full `zod`,
  80.1 with `zod/mini`; worker 37.8 -> 19.4. The check costs about 10 kB on the
  first load and 9 kB in the worker.

**Problems met and fixed**

- Full `zod` cost 28 kB gzip on the entry chunk for two schema files. `zod/mini`
  does the same job for 10, at the price of `z.optional(x)` instead of
  `x.optional()` and a looser type on the recursive tagged-value schema.
- The recursive schema needs an explicit `z.ZodMiniType`; without it TypeScript
  infers `unknown` and every `z.tuple` that contains it fails to typecheck.

## 2026-12-02 - a sixth gate: the problem's own worked examples

**Built**

- `DemoExample` and a required `examples` list on `DemoSpec`; one `examples.ts`
  per problem, three worked examples each.
- `scripts/gates-core.ts`: an `examples` gate that runs every approach on every
  example in the sandbox and compares the answer exactly, and a
  `checkReferenceOverride` option so a test can make the reference agree with a
  wrong solution.
- `npm run gates` now prints six gates per problem.

**Checked, not assumed**

- 394, 167 and 102: 6 gates, 6 passed, 0 failed, exit 0.
- The case that motivated the gate: one line off in the source and in the
  reference - differential passes, examples fails, and the message says what the
  example expected.
- `npm run check`: typecheck, lint, 224 tests in 25 files, build, 6 browser tests.

**Problems met and fixed**

- My first 102 example was an empty tree, which the typed input refuses by design
  ("Type a tree like 3, 9, 20, ..."). The example was wrong, not the parser; it is
  a three-node tree now.
- The `examples` field went into the provenance record by mistake when I patched
  the test fixture, because both objects have an `approaches` key. Fixed in the
  fixture, not the type.

## 2026-12-02 - the panel list, the identity rule, the node protocol

**Built**

- `PlanLayout.panels: PlanPanel[]` (`{ id, views }`) replaces `canvas` + `rail`;
  `Player` walks the list in order, the contract test checks panel ids are
  unique and every view is placed once, and the gates check the panel count.
- `ViewIdentity = "slot" | "value"` on the array and queue views, plumbed through
  `toItems(value, identity)`; default "slot", so nothing existing changes.
- `ViewNode { id, label, detail?, state? }` and `toNodes(value, state)` in
  `trace/values.ts`: a Map becomes one node per key with the value as detail, a
  Set one per member, and a parallel array supplies each node's state.
- `PlanSchema` covers `panels` and `identity`, so a plan from the worker is
  checked against the new shape.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 229 tests in 25 files, build, 6 browser tests.
- Six gates per problem, all passing, exit 0.
- All 60 steps of the five approaches and all five open listings: pixel-identical
  to the build before the worker change, console silent.

**Problems met and fixed**

- The schema still described `rail` after the plan changed: `parsePlan` would
  have stripped `panels` from every plan crossing the worker boundary, and no
  type error would have caught it because zod's object type is inferred, not
  checked against `Plan`. The new test that parses a real plan is what would have
  failed; I caught it by grepping the file rather than by trusting the build.

## 2026-12-02 - the map view, and a fourth problem that needs it

**Built**

- `MapView` (`src/components/views/MapView.tsx`): a map or a set as a table of
  rows. Key left, arrow, value right, a header naming the columns. Rows are keyed
  by node id and use `layout`; a new row enters from the left; a node whose state
  is `hit` takes the accent ring and the accent key and value. An empty map keeps
  its box, its two columns and says `empty`.
- `kind: "map"` in `Plan` and in `PlanSchema`, with `statesSource` (one state per
  row) and a declared `shape: "map" | "set"`.
- `1. Two Sum` (`src/demos/twoSum1/`): one pass with a map, the fourth problem and
  the first that uses the new view. Nine beats on the default input, its own
  reference, three worked examples, a `fetch: false` provenance record.
- `scripts/gates.mjs`: an exact problem id now wins outright before fuzzy
  matching, so `two-sum-1` cannot resolve to `two-sum-167`.
- `src/styles/views.css`: the `map / set` block.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 250 tests in 26 files, build, 6 browser tests.
- Six gates on `two-sum-1`, all passing, exit 0: `execute` 9 beats, `"[0, 3]"`;
  `differential` 12 random inputs; `examples` 3 of 3; `markers` 5; `goldens`.
- All 60 steps of the five earlier approaches, closed and open listing:
  pixel-identical to the build before this change, console silent.
- The view itself, in dark and in light, at the empty step, the three-row step
  and the hit step, read by eye.

**Problems met and fixed**

- The shape was inferred from the nodes (`every(node => node.detail ===
undefined)`), so the empty map at step 0 rendered as a set with a `MEMBER`
  header. Found in the screenshot, not in the tests, because the tests only
  rendered a non-empty map. Fixed by making `shape` a declared field and adding a
  test for the empty case.
- `.map { width: 100% }` did nothing: its parent is a shrink-to-fit flex item in
  the rail, so the table sat at 78px in a 558px panel. Fixed by letting the view's
  own root grow (`.map-view { flex: 1 1 auto }`) and capping the table at 420px.
- The default input `[2, 7, 11, 15]` found its pair on the second element, so the
  map never held more than one row - "adding shows a row appear" was a single
  row appearing. Changed the default to `[2, 11, 15, 7]`: three rows accumulate,
  then the lookup lights the first one. Nine beats, inside the 5-16 bound.

## 2026-12-02 - 217, the first real set

**Built**

- `217. Contains Duplicate` (`src/demos/containsDuplicate217/`): one pass with a
  `Set`, nine beats on `[1, 2, 3, 1]`, its own reference, three worked examples, a
  `fetch: false` provenance record. The set view is declared `shape: "set"`, so it
  draws one column with the header `member`.
- The set panel sits where the map panel sits in 1: canvas `nums`, one panel for
  the set, one for `at` and `answer`. Same shell, no split.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 266 tests in 26 files, build, 6 browser tests.
- Six gates on `contains-duplicate-217`, all passing, exit 0.
- The set view read by eye at the two-row step and at the hit step.

**Problems met and fixed**

- The first state expression lit the member just added: at the add beat the set
  already holds `at`, so `seen.has(at)` is true there too. The lookup runs before
  the add, so the set's size still equals `i` at a lookup; gating the light on
  `seen.has(at) && seen.size === i` lights the row only when a lookup found it.
- A `hit` variable computed in one watch entry and read in another resolves to
  nothing: the entries are evaluated independently, so `states` saw `undefined`
  and no row ever lit. The state expression has to be self-contained.

## 2026-12-02 - 206, and a list drawn as arrows

**Built**

- `LinkedView` (`src/components/views/LinkedView.tsx`): nodes laid out in a fixed
  row, joined by SVG paths read from the trace - one arrow per node, into the
  next node's left edge, over the top and down into the target when the pointer
  goes backwards, and underneath into a `null` stub when it points at nothing.
  Nodes keep their place; only the arrow moves. `prev` and `curr` hang over the
  nodes they are on and sit in the panel as scalars.
- `kind: "linked"` in `Plan` and `PlanSchema`: `source` (values), `nextSource`
  (index per node, -1 for null) and `pointers`.
- `206. Reverse Linked List` (`src/demos/reverseList206/`): a real chain of
  nodes, eleven beats on `[1, 2, 3]`, its own reference and three examples.

**Checked, not assumed**

- `npm run check`: typecheck, lint, tests, build.
- Six gates on `reverse-linked-list-206`, all passing, exit 0: `execute` 11 beats,
  `"[3, 2, 1]"`; `differential` 12 random inputs; `examples` 3 of 3; `markers` 5;
  `goldens`.
- The view read by eye at the first beat and at a flip.

**Problems met and fixed**

- The first pass drew a pointer-at-null as a straight line to the stub, which ran
  across the nodes in between and read as if the chain were intact. Null pointers
  now leave from under the row.
- `toNodes` returns nothing for a plain number array, so the list drew no arrows
  at all until the view built its nodes from the values itself.

## 2026-12-02 - 933, and a queue that is the answer

**Built**

- `933. Number of Recent Calls` (`src/demos/recentCalls933/`): the first problem
  where the queue is the answer rather than a tool. The existing queue view is the
  canvas, so front and back are labelled on the well; every ping joins at the back
  and each ping that has fallen out of the window leaves from the front as its own
  beat.
- The departure beat is conditional (`// @step expire if q.length < k + 1`), so a
  ping that expires nothing does not produce an empty step and a note that claims
  something left when nothing did.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 302 tests, build, 6 browser tests.
- Six gates on `number-of-recent-calls-933`, all passing, exit 0: `execute` 9
  beats, `"[1, 2, 2]"`; `differential` 12 random inputs against a sliding window
  written separately; `examples` 3 of 3; `markers` 5; `goldens`.
- Both screenshots read by eye.

**Problems met and fixed**

- The C# mirror numbered its lines from the SOURCE text instead of from the
  displayed listing, so the contract test could not find the line a beat points
  at. The numbers are display-line numbers: markers are not shown, so they do not
  count.
- The first expire note said something leaves at every ping, including the ones
  where nothing does. It is now a conditional beat with a note that is true either
  way.

## 2026-12-02 - 215, and a heap drawn as an array and a tree at once

**Built**

- `HeapView` (`src/components/views/HeapView.tsx`): the heap's cells in a row with
  their indices underneath, an arc up from every cell to each child, and the
  child index rule printed on the root's two arcs (`2i+1`, `2i+2`) so it stops
  being magic. The root always carries the accent because the root is the answer;
  the two cells a repair touched are lit for that beat.
- `kind: "heap"` in `Plan` and `PlanSchema`: `source`, `sizeSource`, optional
  `statesSource`.
- `215. Kth Largest Element in an Array` (`src/demos/kthLargest215/`): a min-heap
  of size k, ten beats on `[3, 2, 1, 5]` with k = 3, answer 2.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 322 tests in 28 files, build, 6 browser tests.
- Six gates on `kth-largest-element-215`, all passing, exit 0.
- Both screenshots read by eye, console silent.

**Problems met and fixed**

- The root lost its accent on any beat where the state array carried an empty
  string for it, because an empty string is not `undefined` and the fallback never
  ran. The root is now the default state and a repair only overrides it.
- An empty heap produced `<svg width="-32">` and a console error; the width is
  floored at zero.
- A worked example had nine numbers, over the six the view allows, so the examples
  gate failed on our own cap. The example was replaced.

## 2026-12-02 - 700, and a tree that shows what it dropped

**Built**

- `pruned` on `TreeView` (`src/components/views/TreeView.tsx`,
  `src/styles/views.css`): a faded node with a dashed outline, one more status
  next to `unvisited`, `visited` and `current`. Nothing else in the renderer
  changed.
- The ordering rule on the picture: every node carries a faint `\u2039` on its left
  edge and `\u203a` on its right, so "smaller is left, bigger is right" is visible
  on the tree itself and not only in the note.
- `700. Search in a Binary Search Tree` (`src/demos/searchBst700/`): one approach,
  seven beats on `[8, 4, 12, 2, 6, 10, 14]` looking for 6. `states` is computed
  from the bounds the path has established: the node being compared, the nodes on
  the path, and everything outside the bounds as `pruned`.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 340 tests in 28 files, build, 6 browser
  tests.
- Six gates on `search-in-a-bst-700`, all passing, exit 0: `execute` 7 beats,
  `"[6]"`; `differential` 12 random inputs against an in-order walk of the found
  subtree; `examples` 3 of 3; `markers` 6; `goldens`.
- Both screenshots read by eye, console silent.

**Problems met and fixed**

- The tree view asked for `values` but the walk never captured it, so every step
  was missing the one value the view is built from. The four drawing arrays are
  now captured by name.
- The turn notes read "6 is smaller than 4" - they used the node the walk had
  just arrived at instead of the one it compared against. A `from` value (the
  parent of the current node) now carries the comparison, and the note names both.

## 2026-12-02 - 207, and an arrow that disappears

**Built**

- `GraphView` (`src/components/views/GraphView.tsx`): nodes in columns by
  dependency depth, cubic arrows with arrowheads, a badge on every node with its
  remaining in-degree, a ring on the frontier, and the arrows leaving the current
  node in accent. Two nodes in the same column bend out to opposite sides, so the
  two-course cycle reads as a loop instead of a tangle.
- `kind: "graph"` in `Plan` and `PlanSchema`: `source`, `columnSource`,
  optional `degreeSource`, `statesSource`, `edgesSource`.
- `207. Course Schedule` (`src/demos/courseSchedule207/`): Kahn's algorithm,
  eleven beats on six courses where `0` feeds `3` and `4`, both feed `5`, and
  `1` and `2` wait on each other. The default input carries that cycle, so the
  frame the problem is really about - four courses out, two left standing - is
  the one the page lands on; the graph is typed in through `numCourses` and
  `prerequisites`, so a graph with no cycle is one edit away.
- The columns are measured, not drawn by hand: a course sits one column right of
  the deepest thing it waits on, and anything a cycle traps goes in one column at
  the far right, which is where the picture says "stuck".

**Checked, not assumed**

- `npm run check`: typecheck, lint, 356 tests in 28 files, build, 6 browser tests.
- Six gates on `course-schedule-207`, all passing, exit 0: `execute` 11 beats,
  `"false"`; `differential` 12 random graphs against a three-colour DFS written
  separately; `examples` 3 of 3; `markers` 7; `goldens`.
- Both screenshots read by eye in dark and light, console silent.

**Problems met and fixed**

- Every node read `blocked` at the beats where the frontier happened to be empty
  on the way through - the counts beat and any take that emptied it - because
  "stalled" was read off `queue.length === 0`. It now asks which beat it is, so
  only the final frame marks the leftovers.
- The edge rule is the subtle part: an edge is used up when the course it leaves
  has been taken _and_ the loop has reached that edge, so the take beat still
  shows all of its arrows and they vanish one at a time. A plain "is the source
  taken" test would have dropped both arrows at the take beat and left the
  release beats with nothing to show.

## 2026-12-02 - 200, and a flood you can watch

**Built**

- `GridView` (`src/components/views/GridView.tsx`): cells in rows and columns with
  a faint ruler on the top and the left, so a cell named as `r,c` in a note can be
  found on the picture. Land and water are not two tints of one square: land is a
  filled, bordered cell with its digit at full contrast and a heavier weight, water
  is an empty dashed square with a faded digit. The flood covers a cell at a time in
  the letter tone, so an island reads as a shape the flood has covered.
- `kind: "grid"` in `Plan` and `PlanSchema`: `source`, `columnsSource`,
  `statesSource`.
- `200. Number of Islands` (`src/demos/numIslands200/`): twelve beats on a 4x4
  grid with three islands, the third of them a single cell. The flood state comes
  from the `seen` array the algorithm keeps anyway; the count moves only on land
  nothing has reached yet, and the note carries how much land is still unflooded.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 372 tests in 28 files, build, 6 browser tests.
- Six gates on `number-of-islands-200`, all passing, exit 0: `execute` 12 beats,
  `"3"`; `differential` 12 random grids against a union-find count written
  separately; `examples` 3 of 3; `markers` 4; `goldens`.
- Both screenshots read by eye in dark and light, console silent.

**Problems met and fixed**

- A stray token from the editor's own text landed inside the `at` watch expression
  and turned it into a syntax error the tracer reported as "Unexpected token '<'" at
  every gate. It was invisible in review and only the compiled body showed it.
- The flood note first reported the stack length after the pop, which is almost
  always zero; it now reports how many land cells are still unflooded, which falls
  as the island is covered.
- Water and land were two shades of the same square in the first cut, and the
  light theme made them nearly identical. Land now carries a fill, a border, a
  heavier digit and an inset highlight against water's dashed empty square.

## 2026-12-02 - 208, and what a shared prefix costs

**Built**

- `TrieView` (`src/components/views/TrieView.tsx`): the character printed on the
  node, so a word reads off the picture instead of out of a note. Placement is
  computed from the shape once: a leaf takes the next free column and a parent sits
  at the middle of its children, which keeps a chain of single children in one
  column and only opens the picture out where a real branch is. States
  `unvisited` / `path` / `current`.
- The word-end mark is a small ring under the character and is deliberately not a
  state. A node can end a word and still be off the path the current walk is on;
  `trie-node--ends` keeps its ring in the muted colour then, so `app` is a word and
  `appl` is not is something the picture says rather than something the note says.
- `kind: "trie"` in `Plan` and `PlanSchema`: `source`, `parentSource`,
  `endsSource`, `statesSource`.
- `208. Implement Trie (Prefix Tree)` (`src/demos/trie208/`): twelve beats on
  `app, apple` with queries `app, appl`. The second insert is the point: the note
  reports `2 new nodes, 3 letters reused`, so the shared prefix is a number and not
  a slogan, and the last two beats are the two queries landing on the same path -
  one on a ringed node, one on a node without a ring.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 388 tests in 28 files, build, 6 browser tests.
- Six gates on `implement-trie-208`, all passing, exit 0: `execute` 12 beats,
  `"true,false"`; `differential` 12 random word lists against a Set-based check
  written separately; `examples` 3 of 3; `markers` 3; `goldens`.
- Both screenshots read by eye in dark, console silent.

**Problems met and fixed**

- The note first spelled a character with `{ch}`, which the contract test rejects as
  an unbound `{`; the letters go into the note as plain text now.
- The search beat threw when a query ran off the path - the step read a node that
  did not exist yet. It now guards the missing node and the note says the walk left
  the path, which is the case that has to be showable: `appl` is a prefix, not a
  word.
- The first placement put a single-child chain diagonally, because a parent was
  averaged over its children's columns before the child had a column. Leaves are
  placed first and parents after, which makes the chain vertical.
- The panel's `word` view showed `none` at the query beats, because the insert loop
  had ended and `word` was out of scope. It now falls back to `query`, so the panel
  names the string the walk is actually on.
- The C# root line held a `\0` escape, and the listing test's own unquoter reads
  `\0` as `0`, so the copied listing no longer matched its file. The root line
  drops the character field; it carries only `parent`.

## 2026-12-02 - 48, and four cells trading in one beat

**Built**

- `pairsSource` on the grid view (`Plan`, `PlanSchema`, `ViewSpecRenderer`,
  `GridView`): a list of `from>to` cell indices, drawn as one thin accent arc per
  pair with the arrowhead at the cell the value lands in. The arcs live in an SVG
  over the grid, positioned in the grid's own coordinates, so nothing is measured
  in the browser. Each arc bows away from the middle of the cells trading this
  beat: a ring's four arcs therefore open outwards and trace the ring instead of
  crossing its middle.
- `48. Rotate Image` (`src/demos/rotateImage48/`): eight beats on a 4x4. The
  four-way swap is one beat, the note names the four cells as `(r,c)` and counts
  the swaps, and the cells already in their final place keep the letter tone, so
  the frame goes green ring by ring. The states are read off the loop variables -
  a cell's ring is its distance to the nearest edge - so the algorithm keeps no
  drawing array.
- The grid now sits at `width: max-content` with auto margins, which is what lets
  the arcs use the same coordinate system as the cells.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 407 tests in 29 files, build, 6 browser tests.
- Six gates on `rotate-image-48`, all passing, exit 0: `execute` 8 beats,
  `"13,9,5,1 14,10,6,2 15,11,7,3 16,12,8,4"`; `differential` 12 random matrices
  against a transpose-and-reverse written separately; `examples` 3 of 3; `markers`
  4; `goldens`.
- Screenshots read by eye in dark and light: the four corners trading, the inner
  ring trading, and the finished matrix all green.

**Problems met and fixed**

- The open note used `{n}` while the watch list only had `cols`; the contract gate
  caught the unfilled placeholder.
- The arcs first bowed only 16px, which put them across the digits of the cells
  between the pair; 30px puts them in the gutter along the ring's inner edge.
- The cell names in the note ran together (`0,0 3,0 3,3 0,3`); each is wrapped in
  parentheses now, which is what a coordinate looks like in the code panel.
- The ring panel said `none` on the last beat, because the loop variable was out of
  scope; it says `done` now.

## 2026-12-02 - 684, and a set you can point at

**Built**

- `GroupsView` (`src/components/views/GroupsView.tsx`): one box per set, the
  members as chips inside it, the root printed on the box. The question union-find
  answers is "are these two connected", and a shared box is that answer as a
  picture; a merge is two boxes becoming one. `kind: "groups"` in `Plan` and
  `PlanSchema`: `source`, `rootSource`, `statesSource`.
- The edge that closes a loop is not explained only in the note: both its ends go
  to the danger tone and the box they land in is outlined in it, so the beat where
  the walk stops is the beat that looks different.
- `684. Redundant Connection` (`src/demos/unionFind684/`): seven beats on six
  nodes. The panel carries the parent array with a pointer on each end of the edge
  being read, so a union is a pointer changing in the array while a box merges on
  the canvas. The sets come from walking the same `parent` array the algorithm
  keeps.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 423 tests in 29 files, build, 6 browser tests.
- Six gates on `redundant-connection-684`, all passing, exit 0: `execute` 7 beats,
  `"[6,1]"`; `differential` 12 random graphs against a depth-first search that
  removes each edge in turn; `examples` 3 of 3; `markers` 4; `goldens`.
- Final beat read by eye in dark: one box, six chips, the box and both ends in the
  danger tone, the array showing `0,2,4,4,6,6,6` with a on 6 and b on 1.

**Problems met and fixed**

- The sets count read `undefined` at the first beat: the expression called the
  algorithm's `root` before its `const` declaration, and `typeof` on a binding in
  its own temporal dead zone throws. The count walks `parent` directly now.
- The note said "1 sets left" at the last merge; it reads "Sets left: {sets}",
  which is right for every number without a plural rule.

## 2026-12-02 - 125, and a pattern with no new view

**Built**

- `125. Valid Palindrome` (`src/demos/palindrome125/`): twelve beats on
  "never odd or even". The array view carries the string, with `l` and `r` as its
  two pointers, the cells behind `l` and ahead of `r` in the letter tone once
  they have matched, and the cells that are not letters or digits in the faint
  tone. A skip is its own beat, because not copying anything out is the part of
  this problem people get wrong.
- No new view kind. This is the first of the sixteen patterns and the point of
  putting it first: the array with two pointers carries a third problem without
  being touched.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 439 tests in 29 files, build, 6 browser tests.
- Six gates on `valid-palindrome-125`, all passing, exit 0: `execute` 12 beats,
  `"true"`; `differential` 12 random strings against a keep-the-letters-and-reverse
  check; `examples` 3 of 3; `markers` 6; `goldens`.
- Both screenshots read by eye in dark: the pair under the pointers, and the end
  with every letter green and the answer true.

**Problems met and fixed**

- The `same` beat was captured after both pointers had already moved in, so the
  note described the pair the walk was about to compare - it read "r and match"
  when the space had not been skipped yet. The marker sits before the two
  assignments now.
- The legend called the comparing pair `digit` (amber) while the cells are drawn
  in the accent; it uses `accent` now.
- The answer card said `none` for eleven beats. It says `so far` until there is
  something to say.
- On the last beat the two pointers had crossed, which drew `r` to the left of
  `l` and read as a mistake. They are hidden once `l >= r`.

## 2026-12-02 - 33, and the half that is still in order

**Built**

- `33. Search in Rotated Sorted Array` (`src/demos/searchRotated33/`): six beats on
  `4, 5, 6, 7, 0, 1, 2` looking for 0. The array carries lo, mid and hi; the half
  that is still in order takes the letter tone, the discarded half fades, and the
  mid pointer disappears once the range has moved past it. Two beats per range:
  which half is sorted, then the discard. No new view.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 455 tests in 29 files, build, 6 browser tests.
- Six gates on `search-rotated-33`, all passing, exit 0: `execute` 6 beats, `"4"`;
  `differential` 12 random rotated arrays against a plain scan; `examples` 3 of 3;
  `markers` 5; `goldens`.

**Problems met and fixed**

- The parser refused a rotation by zero, which is still a rotated array; the
  differential gate found it on the first random input. A single drop is now
  required only when the first element is smaller than the last.
- The legend called the cell being read amber while the cell is drawn in the
  accent.
- The mid pointer stayed on a cell the range had already discarded, which read as
  the search looking at something it had thrown away.

## 2026-12-02 - 912, and two runs becoming one

**Built**

- `912. Sort an Array` (`src/demos/sortArray912/`): nine beats on eight numbers,
  merge sort built from the bottom up. The canvas is the array with the two runs
  being merged in the letter and bracket tones and lo, mid and hi marking where
  each run starts; the scratch array sits below it, so the merge is a second
  picture filling in rather than the first one quietly changing. Run length and
  the merge count are in the panel. No new view: it is the array view twice.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 471 tests in 29 files, build, 6 browser tests.
- Six gates on `sort-array-912`, all passing, exit 0: `execute` 9 beats,
  `"1,2,3,4,5,6,7,8"`; `differential` 12 random arrays against the language's own
  sort; `examples` 3 of 3; `markers` 3; `goldens`.
- Screenshots by eye, dark and light: the merge of two runs of two, and the last
  beat with both arrays green.

**Problems met and fixed**

- A merge whose right half is empty (a run that ends at the end of the array) was
  a beat that copied a run onto itself, and its note said "runs of 2 cells merge
  into one run of 2". The merge is skipped when `mid === hi`, which took the walk
  from eight beats to nine on a fuller input and removed the no-op.
- The note said "runs of 1 cells". It no longer names the run length at all: the
  panel has it, and the note says what the merge does.
- On the last beat the tones read from `lo`, which is out of scope once the loops
  are over, so both arrays went plain exactly when everything is sorted. The
  sorted case is tested first, from `width`, which is still in scope.
- Below four numbers the walk was over in two beats, under the five-beat floor;
  the parser asks for at least four.

## 2026-12-02 - 509, and the subtree the memo takes away

**Built**

- `509. Fibonacci Number` (`src/demos/fibonacci509/`): nine beats on `n = 4`. The
  canvas is the whole call tree fib(4) would walk if nothing were remembered, and
  the memo is a map in the panel. A call the memo answers is a node the walk never
  enters, drawn dashed, and the second time a question is asked the picture shows
  the answer already sitting in the map. No new view: 102's tree and 1's map.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 487 tests in 29 files, build, 6 browser tests.
- Six gates on `fibonacci-509`, all passing, exit 0: `execute` 9 beats, `"3"`;
  `differential` 12 random n against a two-value loop; `examples` 3 of 3;
  `markers` 5; `goldens`.
- Screenshots by eye, dark: a memo hit and the last beat.

**Problems met and fixed**

- The `done` marker sat above `return go(n)`, so it fired before the recursion and
  the walk began with "worked out in 0 calls". The call happens first now.
- The hit note named the value as if it were the call: "fib(1) is already in the
  memo, so fib(2) returns". It says what the memo holds for that call.
- The two nodes under the fib(2) the memo answers were drawn as worked out, because
  a node the walk never enters kept the zero it was built with and zero reads as
  "already returned". Never entered is tested first now.
- The answer card said `none` for six beats. It says `so far` until the memo has
  the answer.

## 2026-12-02 - 509 again: the stack, and the way back up

**Built**

- `509. Fibonacci Number` now draws the call stack beside the memo, and the walk
  has the two halves of a call instead of one: `enter` pushes a frame and says
  how deep it is and who it goes back to, `return` takes the frame off with the
  number it hands back. Fourteen beats on `n = 4`: five frames go on, five come
  off, and the two calls the memo answers are one beat each.
- The contrast is the lesson: the tree holds every call that ever happened, the
  stack holds only the ones still open, and a frame the memo answers is on and
  off in a single beat with its subtree never entered.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 487 tests in 29 files, build, 6 browser tests.
- Six gates on `fibonacci-509`, all passing, exit 0: `execute` 14 beats, `"3"`;
  `differential` 12 random n against a two-value loop; `examples` 3 of 3;
  `markers` 5; `goldens`.
- Screenshots by eye, dark: a frame going on four deep, and a call the memo
  answers with its frame on top and its node dashed in the tree.

**Problems met and fixed**

- With a beat for every push and every pop the walk no longer fits above four:
  `n = 5` is 22 beats, past the sixteen-beat ceiling. The parser asks for 2 to 4,
  which is the range where the descent and the unwind both read.
- The random inputs still generated 0 and 1, which the new floor rejects; the
  differential gate caught it on its first run.
- A frame's own argument is its label, and where it returns to is the frame under
  it - so the note says it in words as well, because the drawing alone makes the
  reader do that work.

## 2026-12-02 - 509 once more: the stack on its own

**Built**

- The tree is gone from this problem. The call stack is the canvas: frames go on
  at `enter` and come off at `return`, bottom to top, with the top frame in the
  accent. The memo is a panel, and the scalars are the other.
- Every return names three things: the number coming back, the frame it lands in,
  and what that frame is still waiting for. "fib(2) comes off the stack with 1 and
  lands in fib(3), which was waiting for it. fib(3) still needs fib(1)."
- A call the memo answers never goes on the stack: no frame, the answer lands in
  the caller, and the memo row for it is the only thing that moves. That is where
  the work that would have been done twice shows now that the tree is gone.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 487 tests in 29 files, build, 6 browser tests.
- Six gates on `fibonacci-509`, all passing, exit 0: `execute` 14 beats, `"3"`;
  `differential` 12 random n; `examples` 3 of 3; `markers` 5; `goldens`.
- Screenshots by eye, dark: a frame coming off four deep, and a memo hit with the
  stack unchanged.

**Problems met and fixed**

- The count of calls the memo saves was read from the tree's node list, so it
  printed `undefined` once the tree was gone. It comes from the call tree's own
  count, which is still built to know where each call returns to.
- "1 frames live" - the depth now reads as "4 deep" and the plural is gone.

## 2026-12-02 - 46, and the cell the backtrack rewrote

**Built**

- `46. Permutations` (`src/demos/permutations46/`): eight beats on `1, 2, 3`. The
  path is the canvas, one slot per cell, and the arrangements found so far are a
  map in the panel keyed by the order they were found in, so a row appearing is a
  whole arrangement finished.
- The taking back is in the picture rather than only in the note: a cell that kept
  its number from the arrangement before it is in the letter tone and the cells
  the backtrack rewrote are in the accent. `1,2,3` to `1,3,2` keeps the first cell
  and rewrites two; `1,3,2` to `2,1,3` rewrites all three.
- No new view: an array and a map.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 503 tests in 29 files, build, 6 browser tests.
- Six gates on `permutations-46`, all passing, exit 0: `execute` 8 beats, the six
  arrangements in order; `differential` 12 random triples against a walk that
  permutes the remaining numbers; `examples` 3 of 3; `markers` 3; `goldens`.
- Screenshots by eye, dark: the third arrangement with all three cells rewritten,
  and the last beat with the path empty.

**Problems met and fixed**

- The note promised "then the last number comes off the path", which is not true
  on the final beat; it describes the method instead.
- The differential check compared the two lists after stripping the brackets, so
  every random input disagreed. It splits the rows first.
- Three numbers is the size the walk fits in: four is 24 arrangements, and one
  beat each is past the sixteen-beat ceiling.

## 2026-12-02 - 53, and the run that crosses the middle

**Built**

- `53. Maximum Subarray` (`src/demos/maxSubarray53/`): thirteen beats on
  `-2, 1, -3, 4, -1, 2`. The array is the canvas: the segment being solved is the
  part that is not faded, its two halves carry the letter and bracket tones so the
  split is visible, and at a cross beat the run that crosses the middle is the
  accent. No new view.
- The crossing is the beat worth watching: at the top segment the best run is
  `1, -3, 4, -1, 2` = 3, which loses to the right half's 5 - the answer is 5, and
  the picture shows why.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 519 tests in 29 files, build, 6 browser tests.
- Six gates on `max-subarray-53`, all passing, exit 0: `execute` 13 beats, `"5"`;
  `differential` 12 random arrays against every run added up; `examples` 3 of 3;
  `markers` 4; `goldens`.
- Screenshots by eye, dark: the top-level cross beat, and the beat where the
  crossing is the whole segment.

**Problems met and fixed**

- The crossing cells were drawn with the tone `accent`, which has no class on an
  array cell - the accent cell class is `hot`. Nothing was coloured at all until
  the screenshot showed it. `46` had the same mistake on its changed cells and is
  fixed in the same commit.
- One number is under the five-beat floor (a leaf, then done), so the parser asks
  for at least two, and the random inputs start at three.

## 2026-12-02 - 3, the window that slides (the gap in the list)

**Built**

- `3. Longest Substring Without Repeating Characters`
  (`src/demos/longestSubstring3/`): fifteen beats on `abcabcbb`. The string is the
  canvas with a pointer on each edge of the window, the cells the left edge has
  slid past are faded, and the map of character to last index is the panel that
  makes the jump one lookup instead of a search. No new view.
- The beats are the two things that happen to a window: it grows by one, or the
  left edge jumps past a repeat. The jump is the beat worth watching.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 535 tests in 29 files, build, 6 browser tests.
- Six gates on `longest-substring-3`, all passing, exit 0: `execute` 15 beats,
  `"3"`; `differential` 12 random strings against growing every start; `examples`
  3 of 3; `markers` 4; `goldens`.
- Screenshots by eye, dark: a grow beat and the first jump of the left edge.

**Problems met and fixed**

- Fifteen beats on eight characters is close to the ceiling, so a string that
  repeats on every step is refused with a sentence rather than drawn past sixteen.
- The header quoted the answer (`"3"`), because a string input sets the default
  quoting; the input carries its own quotes now and the number is bare.

## 2026-12-02 - 62, the table that remembers

**Built**

- `62. Unique Paths` (`src/demos/uniquePaths62/`): eleven beats on a 3 by 3 grid.
  The table is the canvas, the cell being written is lit, the two cells it adds
  come in as arrows, and the panel names the cell and the number it just got.
  No new view.
- The beat is one cell, because the recurrence is the whole idea: a cell is the
  cell above it plus the cell to its left, and the top row and left column are 1
  because they have exactly one way in.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 551 tests in 29 files, build, 6 browser tests.
- Six gates on `unique-paths-62`, all passing: `execute` 11 beats, `"6"`;
  `differential` 12 random sizes against the binomial coefficient; `examples` 3 of
  3; `markers` 4; `goldens`.
- Screenshots by eye, dark: a cell in the middle of the grid and the answer.

**Problems met and fixed**

- The worked examples include 3 by 7, which is 21 cells and cannot be drawn in
  sixteen beats. The parser now checks only that the sides are whole numbers, and
  the picture refuses a grid it cannot draw with a sentence; the run itself has no
  such limit, so the example still executes and still has to be right.
- The panel's cell read `none` on the last beat, when the loops are over; it names
  the cell the answer came from instead.

## 2026-12-02 - 55, one number carried forward

**Built**

- `55. Jump Game` (`src/demos/jumpGame55/`): seven beats on `[2,3,1,1,4]`. The
  array is the canvas with two pointers, the cell being read and the furthest cell
  the walk can count on; cells past the reach stay cold, cells behind the walk
  fade. No new view.
- The beat is one cell, because the greedy is one line: the reach is the best of
  itself and this cell's own jump. The beat where a cell sits past the reach is
  the one that says false.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 567 tests in 29 files, build, 6 browser tests.
- Six gates on `jump-game-55`, all passing: `execute` 7 beats, `"true"`;
  `differential` 12 random rows against walking back from the end; `examples` 3 of
  3; `markers` 4; `goldens`.
- Screenshots by eye, dark: the reach leaving the walk pointer behind, and the
  last beat.

**Problems met and fixed**

- On the last beat the reach is 8 on a five-cell row, because a jump may overshoot
  the end. The note now says the reach is at or past the last index rather than
  claiming it covers a cell that does not exist.
- The `at` card read `-1` once the loop was over; it says `done`, and the pointer
  it drives still disappears.

## 2026-12-02 - 994, rot one layer a minute

**Built**

- `994. Rotting Oranges` (`src/demos/rottingOranges994/`): six beats on the
  three by three example. The grid is the canvas, and the queue is its own panel
  because the queue is the BFS: its front is what spreads next minute. No new view.
- The beat is a minute, not a cell, because that is the problem's rule: every
  fresh orange next to a rotten one rots at the same time. The inner loop freezes
  the queue's length first, and that is what makes "at the same time" true.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 583 tests in 29 files, build, 6 browser tests.
- Six gates on `rotting-oranges-994`, all passing: `execute` 6 beats, `"4"`;
  `differential` 12 random grids against a distance BFS; `examples` 3 of 3;
  `markers` 3; `goldens`.
- Screenshots by eye, dark: a minute mid-spread, and the last minute.

**Problems met and fixed**

- The minute note said the queued oranges "are waiting to spread on the next
  beat", which is false on the last minute, when nothing fresh is left. It now
  says what happened this minute and what the queue holds.

## 2026-12-02 - 112, the tree and the frames

**Built**

- `112. Path Sum` (`src/demos/pathSum112/`): twelve beats on the six-node tree with
  target 22. The input tree is the canvas with the node being visited lit and the
  frames still on the stack tinted; the call stack is a panel below it; the answer
  card stays `so far` until the root hands its boolean back.
- `src/demos/pathSum112/walk.ts` replays the walk once to learn, per call, who
  called it, what it was handed, what it hands back and whether the frame below
  still has a branch to try. That is what lets every return beat name the value,
  the waiting frame and what that frame still needs, the way 509 does.
- A return beat carries the call's own number, not the running count of calls. With
  the count alone every return on the way up named the last frame that had been
  pushed, which was wrong on three of the five returns.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 599 tests in 29 files, build, 6 browser tests.
- Six gates on `path-sum-112`, all passing: `execute` 12 beats, `"true"`;
  `differential` 12 random trees against collecting every root-to-leaf sum;
  `examples` 3 of 3; `markers` 5; `goldens`.
- Screenshots by eye, dark: a descent four frames deep, and the last return.

**Problems met and fixed**

- Two watches were named after the code's own variables. `root` captured the tree
  parameter instead of the root index, and `left` captured the subtraction inside
  the call instead of the tree's left-child array, so the tree drew as an empty
  box and then as one flat row. They are `rootIndex`, `childLeft` and `childRight`
  now, and the rule is that a watch name never shadows a name in SOURCE.
- Node states were read off the replay's call numbers alone, so ancestors showed as
  already returned and a node not yet reached showed as visited. A node is now
  current if it is the call in play, on the stack if it is one of that call's
  ancestors, returned only if its call was entered before this beat.

## 2026-12-02 - session 19

**Built**

- `851. Loud and Rich`, one approach (`memo`): ask everyone richer, remember the
  answer. The graph is the canvas, arrows pointing from a person to the people
  richer than them, because that is the way the question travels; the call stack
  sits in a panel beside it and the answers fill in along the bottom.
- A memo hit is a beat with no frame: the stack at that beat is the caller's, and
  the note says the memo handed the answer straight back. Three of the thirteen
  beats are those hits, which is the whole point of the problem.
- `src/demos/loudAndRich851/walk.ts` replays the walk once to learn, per call, who
  called it, whether the memo answered it, what it hands back and whether the frame
  below still has people to check.
- No new view kind: 207's graph, 509's stack, the array for the answers.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 615 tests in 29 files, build, 6 browser tests.
- Six gates on `loud-and-rich-851`, all passing: `execute` 13 beats,
  `"[1, 1, 2, 3]"`; `differential` 12 random graphs against collecting everyone
  richer with an explicit stack; `examples` 3 of 3; `markers` 5; `goldens`.
- Screenshots by eye, dark: the third frame going on, the last return, and the end.

**Problems met and fixed**

- The accessors were keyed on the running call count alone, so a run of returns at
  the same count all named the last frame pushed. A call now enters at its own
  number and returns at whatever the count has reached, and the person in hand
  tells siblings apart.
- "Is this person answered yet" cannot be read off the call count either, because
  a parent and its last child return at the same count. The walk records each
  beat's place in the walk, and an answer appears exactly when its frame comes off.
- `person` is out of scope on the open and done beats, so the watch expression
  guards it; an unguarded reference left every note on those two beats saying
  `undefined`.

## 2026-12-02 - session 20

**Built**

- `191. Number of 1 Bits`, two approaches, so the chip row shows: `clear-lowest`
  and `shift`. The row of bits is the canvas, a 1 stands out and a 0 stays faint,
  and one pointer sits on the cell that approach is working on.
- The pair is the lesson: clearing the lowest set bit finishes in one beat per 1
  (six beats on 170), while reading and shifting takes one beat per bit position
  (ten beats on the same number). Switching chips on one input shows it directly.
- `src/demos/numberOf1Bits191/bits.ts` holds the row helpers, handed to the
  recorder as context so a watch expression can call them with `n` and `count`.
  The width is fixed by the typed number, so the row keeps its length all the way:
  a cleared bit becomes a 0 where it stands, a shifted number slides right.
- No new view kind: the array with a tone and a pointer, and two scalars.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 641 tests in 29 files, build, 6 browser tests.
- Six gates on `number-of-1-bits-191`, all passing: `execute` 6 beats `"4"` and 10
  beats `"4"`; `differential` 24 runs on 12 random numbers against counting the 1s
  in the binary text; `examples` 6 of 6; `markers` 6; `goldens` for both.
- Screenshots by eye, dark: a clear beat with the pointer on the lowest 1, and a
  shift beat with the row moved one cell right.

**Problems met and fixed**

- The listing test wants the copied C# literal to match the file byte for byte, so
  an approach file's `declaration` is `const CSHARP = [`, not `export const`.
- "1 set bits left" reads wrong, so the clear note ends with `Set bits left: 1`.

## 2026-12-02 - session 21

**Built**

- `9. Palindrome Number`, one approach (`reverse-half`): peel digits off the tail
  and put them on the front of rev until rev catches up, then compare the halves.
  The digits of x are the canvas with a pointer on the digit that comes off next,
  and the digits of rev are built up in a row beside a rev scalar.
- The two rows meeting is the answer, and the loop stopping halfway is what makes
  the approach overflow-free - both are things the picture says, not the note.
- `src/demos/palindromeNumber9/digits.ts` holds the row helpers: the row keeps the
  width of the typed number, so a peeled digit goes faint where it stood instead
  of the row shrinking under the pointer.
- No new view kind: two arrays and a scalar.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 657 tests in 29 files, build, 6 browser tests.
- Six gates on `palindrome-number-9`, all passing: `execute` 5 beats `"true"`;
  `differential` 12 random numbers against reading the digits backwards as text;
  `examples` 4 of 4 (121, -121, 10, 12321); `markers` 4; `goldens`.
- Screenshots by eye, dark: a peel beat mid-row, and the compare beat with both
  rows filled.

**Problems met and fixed**

- A watch expression pasted a guarded ternary in without parentheses, so
  `rev === typeof x === 'undefined' ? start : x || ...` bound the wrong way and the
  verdict filled as the input number. The guard is parenthesised once, in `REST`.
- The peel pointer first sat on the leftmost digit still left instead of the last
  one, and then stayed on after the loop stopped. It now sits on the last cell
  while the loop runs and disappears at the compare beat.
- The input parser refused negatives, so the -121 example could not be typed at
  all. It takes them now and the early-return beat is the one that shows.

## 2026-12-02 - session 22

**Built**

- `155. Min Stack`, one approach (`second-stack`): a second stack carrying the
  smallest value so far. Both stacks are drawn side by side, values and minimums,
  with the top of each highlighted and a min scalar beside them.
- Every beat is one call on the stack - push, pop or min - so the picture says what
  the design buys: min() reads the top of the second stack, and a pop takes both
  tops off together, so nothing is ever searched.
- No new view kind: two stacks and a scalar.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 673 tests in 29 files, build, 6 browser tests.
- Six gates on `min-stack-155`, all passing: `execute` 8 beats `"[3, 3]"`;
  `differential` 12 random call lists against taking the smallest of everything on
  the stack each time; `examples` 3 of 3; `markers` 5; `goldens`.
- Screenshots by eye, dark: the third push with both stacks three deep, and the
  min call after the pop.

**Problems met and fixed**

- The C# listing was written as the class the problem asks for, so its lines did
  not mirror SOURCE and the contract test caught it. It is a line-for-line mirror
  of the executed function now; the class shape lives in the note, not the panel.
- The push note said "the smaller of 5 and the nothing under it" on the first push.
  It says "the smaller of {pushed} and what was under it" now, which reads on an
  empty stack too.

## 2026-12-02 - session 23

**Built**

- `54. Spiral Matrix`, one approach (`turn-right`): keep a heading and a grid of
  what has been taken, and turn right whenever the next cell is off the grid or
  already taken. No four bounds to keep in step.
- The grid is the canvas with the taken cells tinted and the cursor lit, the answer
  is built in a row under it, and a heading scalar says which way the cursor points.
  The beat is one cell, because a cell is what the answer is made of, and the turn
  happens exactly where the picture shows the way ahead blocked.
- No new view kind: 994's grid, the array for the answer, a scalar.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 689 tests in 29 files, build, 6 browser tests.
- Six gates on `spiral-matrix-54`, all passing: `execute` 14 beats on a 3 by 4,
  `"[1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7]"`; `differential` 12 random shapes
  against walking the four edges and shrinking the bounds; `examples` 3 of 3;
  `markers` 3; `goldens`.
- Screenshots by eye, dark: the corner where the cursor turns from right to down,
  and the last beat with every cell taken.

**Problems met and fixed**

- The random values join rows with " / ", so the parser had to accept a slash as a
  row separator as well as whitespace; without it the differential gate read "/"
  as a cell.
- The lint rule refuses a needless escape inside a character class, so the
  separator is `[/\s]`, not `[\/\s]`.

## 2026-12-02 - session 24

**Built**

- `src/demos/patterns.ts`: the sixteen patterns in teaching order, each naming the
  problems that teach it, plus the seven problems that came before them. This is
  the one place that order lives.
- `src/demos/readme-block.ts` and `src/demos/readme.test.ts`: the README's problem
  list is generated from the registry and the pattern map, and a test compares the
  file to it. Adding a problem without listing it fails the test, so the front page
  cannot describe a repo that no longer exists. Rewrite it on purpose with
  `UPDATE_README=1 npx vitest run src/demos/readme.test.ts`.
- The README itself was eleven problems out of date: it said thirteen problems, no
  worker, and listed grids, linked lists and trees as not built. It now says thirty
  problems, thirty-three approaches, sixteen patterns, notes the run happens in a
  Web Worker, names the twelve view kinds, documents `npm run gates -- <id>`, and
  keeps only what is really missing (a validator, LLM plan generation).

**Checked, not assumed**

- `npm run check`: typecheck, lint, 694 tests in 30 files, build, 6 browser tests.
- `npx prettier --check README.md`: clean. The block is bullets, not a table,
  because prettier pads table cells and the generated text then differs from the
  file on every run - a guard that fails for formatting reasons is not a guard.

**Problems met and fixed**

- The block first used a markdown table, and prettier's cell padding meant the
  test and the formatter disagreed about the same file. Bullets settle it: what the
  generator writes is what prettier leaves alone.
- A blank line is needed after the start marker and before the end marker, or
  prettier rewrites the block and the guard fails on a file nobody edited.

## 2026-12-02 - session 25

**Built**

- `src/lib/format.ts`: `formatText` and `formatList`. Sixteen problem files had
  their own `format`, thirteen of them `String(value)` and three of them the same
  bracketed list. They import the lib one under the name they already used, so no
  call site moved.
- `src/lib/input.ts`: `wholeNumber(text, what, limit)` and `showRows(grid, cell,
row)`. Seven `input.ts` files carried the same whole-number check with their own
  cap; three carried their own grid-to-text writer. The cap and the two separators
  are now the only per-problem facts, passed in.
- `src/lib/format.test.ts` and `src/lib/input.test.ts` cover both, including the
  error messages, because those are what a person reads when they mistype.
- No golden changed: every one of these was a move, not a behaviour change, and the
  stored traces prove it.

**Checked, not assumed**

- `npm run check`: typecheck, lint, 700 tests in 32 files, build, 6 browser tests.
- `npm run gates -- 54` and `-- 167`: 6 of 6 each, goldens included.

**Found, not changed**

- A body-level scan of every function in every problem folder now finds no
  duplicated function across two folders. What is left similar is `provenance.ts`
  (thirty near-identical records, 0.9 similarity), `examples.ts` (data), and the
  `buildPlan` / `approach` / `demo` scaffolding every `index.ts` repeats. Folding
  the scaffolding into a factory would save about thirty lines per problem and cost
  every folder its standalone shape, so it is written down here rather than done.
