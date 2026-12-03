# ROADMAP

Each stage has a "done when" that can be checked without asking anyone. Do not
start a stage before the previous one is done.

## Stage 0 - skeleton ✅

- [x] Vite + React + TypeScript + Tailwind + Motion, exact pins, lockfile
- [x] `npm run check` (typecheck + lint + test + build)
- [x] eslint, prettier, editorconfig, gitignore, env example

## Stage 1 - trace helper ✅

- [x] `Recorder.step(line, marker, note, vars)` -> `{ i, line, marker, note, vars }`
- [x] `runProgram`: one `SOURCE` string, `// @step` markers, a `WATCH` list, and
      a beat line read off the text (stage 6)
- [x] tagged primitives: num, str, bool, null, undef, nan, inf
- [x] arrays, Map, Set, plain objects, cycle and depth guards
- [x] stable ids from a `WeakMap`
- [x] notes filled from measured state; unresolved placeholders fail the tests

Done when: a trace serialises to JSON and every note placeholder resolves. ✅

## Stage 2 - views ✅

- [x] `ArrayView` with a travelling pointer and `layout` cells
- [x] `StackView` bottom-to-top with animated push/pop and a travelling top ring
- [x] `ScalarCard` with a change pulse
- [x] `ViewSpecRenderer` dispatching on view kind

Done when: the three views render from a plan with no problem-specific code. ✅

## Stage 3 - player ✅

- [x] code panel with the active line
- [x] previous / next / auto-play / reset, scrubber, counter, speed
- [x] keyboard shortcuts, visible focus, mobile stacking
- [x] snap on multi-step jump, stagger on multi-change steps
- [x] loading, empty and error states

Done when: stepping through 394 shows the real state at every step and nothing
jumps without reason. ✅

## Stage 4 - a second problem (next)

- [ ] `src/demos/<secondProblem>.ts` with its own code, steps and views
- [ ] a picker or a route so both plans can be opened
- [ ] zero changes under `src/components` and `src/player` (that is the test)

Done when: a second problem renders with the renderer untouched. If it needs a
new view kind, add the kind and document it; if it needs a problem name inside
the renderer, the abstraction is wrong - fix it.

## Stage 5 - validator (not started)

- [ ] run the solution against the examples and edge cases before anyone sees it
- [ ] show "verified" / "failed" next to the plan

Done when: a wrong solution is rejected automatically, not by eye.

## Stage 6 - worker sandbox (not started)

- [ ] user or model code runs only in a Web Worker (or QuickJS-wasm)
- [ ] the viewer receives trace data, never code
- [ ] timeouts and a step cap

## Stage 7 - LLM plan generation (not started)

- [ ] pass 1: the model writes code and inputs; we run and measure every variable
- [ ] pass 2: the model chooses views and notes from the measured menu
- [ ] the plan schema is versioned and validated before render

## Stage 8 - caching (not started)

- [ ] cache keyed on a hash of the statement, not the problem number
- [ ] the model echoes the title for confirmation before a plan is reused

## Stage 6 - one source, a golden trace, a real browser ✅

- [x] 394's demo is one `SOURCE` string: markers are the beats, `plan.code` is
      the source minus the marker lines, and no line number is passed by hand
- [x] `WATCH` captures the variables at every beat; a name not in scope records
      `undefined` instead of throwing
- [x] the same 11 beats, the same drawing (394 dark screenshot is pixel-identical)
- [x] golden trace for 394, versioned with `TRACE_SCHEMA`, regenerated on purpose
- [x] Playwright smoke test: all three demos, every step forward and back, no
      console error or warning; `npm run check` runs it

Done when: the displayed source is the executed source and a browser walk of all
three demos is green. ✅

## Stage 8 - every demo in one shape ✅

- [x] 167 and 102 each carry one `SOURCE` string, their own `WATCH` and `NOTES`,
      their own golden trace and drift guard
- [x] no hand-written line number and no hand-mutated drawing variable in any demo
- [x] 167's two visible moves accepted (answer at the `found` beat, the deciding
      line highlighted); 102's three C# highlight moves recorded in DECISIONS
- [x] every step highlights exactly one line, asserted for all three demos

Done when: the three demos are the same kind of file and the drawings did not
move. ✅

## Stage 9 - approaches, and the file tree they forced ✅

- [x] the target layout adopted in the same stage as the approaches, not after it
- [x] `src/index.css` split into `src/styles/` (built CSS identical apart from
      Tailwind's placeholder compat rule, which appears for any multi-file sheet)
- [x] `src/lib/trace.ts` split into `src/lib/trace/`; `demo.ts` split into types
      and `use-live-plan.ts`; moment-of-the-build names renamed
- [x] one folder per problem, with `input.ts`, one file per approach, `index.ts`
- [x] an `Approach` chip row, drawn only for a real choice; switching restarts at
      step 1 and keeps the typed input
- [x] 167 gains `brute-force`, 394 gains `count-build`; 102 stays single-approach
- [x] per-approach golden traces and C# listings; every cross-problem test loops
      over approaches; 93 -> 156 tests, 3 -> 5 browser tests
- [x] old vs new, every step of the three existing solutions: text identical,
      pixels identical; the chip row is the only addition and 102 does not move

Done when: two approaches per problem can be compared on the same input, the
files are in the shape the next stage will add to, and nothing that already
worked moved. ✅

## Stage 10 - the listing, editable in place ✅

- [x] a small toggle turns the listing into editable lines, numbers and the
      current-step highlight kept, no modal
- [x] an edit is scratch and the bar says so, permanently, for as long as any
      line differs: `scratch, not saved, a reload loses it`
- [x] changed lines marked in place (gutter, tint, dot) and counted in the bar
- [x] one button copies the whole listing as the demo file's own array literal;
      one button resets to the committed listing
- [x] nothing written to the repo, no storage, no network; a reload loses the
      edit and the marker says so
- [x] tests for the payload shape and byte equality, the diff, the reset, and a
      browser test that types, marks, copies and resets; 156 -> 180 tests, 5 -> 6
      browser tests
- [x] untouched state pixel-identical to HEAD at every step of all five
      approaches (60 steps, 0 differences)

Done when: he can type over the listing, always knows it is not saved, copies it
back into the file in one action, and resets it. ✅

## Stage 11 - running the C# in the browser (plan only, not built)

- [x] the plan, with measured numbers: `docs/ai/FEASIBILITY-csharp-in-browser.md`
- [ ] decision: build it or leave it: what has to be added, the
      real bundle and first-load cost from a build, how JS and C# run on the same
      input in one page, the cost when he does not open it, what breaks, the
      maintenance cost per new problem, and a recommendation

## Stage 12 - the gates ✅

- [x] `npm run gates -- <problem>`: five gates, one line each with pass or fail
      and a sentence, exit 1 on a failure, `--json` for machines
- [x] `SOURCE` runs in a sandbox with a wall clock and a beat ceiling; an endless
      loop is a readable sentence, not a hang
- [x] differential gate: random inputs from the bounds `input.ts` enforces,
      compared against an independent reference in `reference.ts`
- [x] marker gate: the TypeScript parser decides which statement a marker
      follows; the indentation heuristic is deleted
- [x] tests for the gates: eleven deliberately wrong variants across the three
      problems, each rejected by the gate that owns the mistake; 180 -> 199 tests
- [x] `DECISIONS.md` carries the beat bound, recursion, the statement hash rule
      and the trust boundary

Done when: one command says whether a problem is believable, and a wrong
solution cannot pass it. ✅

## Stage 13 - plans built on request, off the main thread ✅

- [x] no approach builds a plan at import; importing the registry compiles zero
      sources and a test holds it
- [x] the plan is built in a worker that owns the registry, so the page posts
      `{problemId, approachId, values}` and never a source string
- [x] a 4 s wall clock stops a runaway build with a sentence; the last good
      drawing stays on screen
- [x] stale answers are dropped by a ticket, so a slow run cannot overwrite a
      newer one
- [x] first canvas 420/383/372 -> 413/403/400 ms; every step of all five
      approaches still pixel-identical; 199 -> 202 tests

Done when: opening the page runs no solution, and no solution runs on the thread
that draws. ✅

## Stage 14 - ids the tracer owns ✅

- [x] a container's id is the slot it was recorded in, decided by the recorder at
      that moment, not by the identity of the object in memory
- [x] the runner keeps nothing between beats and writes into nothing: the
      `adopted` map and its in-place rewrite are gone
- [x] the same source and input always produce the same ids, so a stored golden
      is comparable
- [x] `TRACE_SCHEMA` 1 -> 2, ten goldens regenerated, diff limited to ids and the
      schema number; every step still pixel-identical; 202 -> 205 tests

Done when: two runs of the same source agree byte for byte, and no id depends on
the order objects were created. ✅

## Stage 15 - versioned shapes, checked at the boundaries ✅

- [x] `PLAN_SCHEMA` and `TRACE_SCHEMA` as zod schemas beside the types, with
      `parsePlan` / `parseTrace` naming the field that failed
- [x] checked on arrival from the worker, on arrival in the worker, and on a
      stored golden before comparison
- [x] `zod/mini`, measured: +10 kB gzip on the entry chunk instead of +28
- [x] every problem carries a provenance record, required by `DemoSpec`, held to
      the statement-hash rule by a test
- [x] 205 -> 223 tests; every step still pixel-identical

Done when: a shape that crosses a line is checked there, and every problem says
where its words came from. ✅

## Stage 16 - the worked examples are a gate ✅

- [x] each problem carries its own worked examples, required by `DemoSpec`
- [x] a sixth gate runs every approach on every example, whatever the reference
      says
- [x] the case that motivated it is a test: source and reference wrong together
      pass the differential gate and fail this one
- [x] 223 -> 224 tests, six gates per problem, all three problems 6/6

Done when: a solution and a reference that share a mistake cannot both pass. ✅

## Stage 17 - what a sixth view needs, before it exists ✅

- [x] `layout.panels`: an ordered list of `{ id, views }` instead of a canvas plus
      a rail; `Player` draws them in order, nothing moves on screen
- [x] `identity: "slot" | "value"` per view, so a set member keeps its id when the
      row above it goes
- [x] a node protocol: `ViewNode { id, label, detail?, state? }` and `toNodes`
      for a Map and a Set, with per-node state from a parallel array
- [x] the plan schema covers both, so a plan from the worker is checked against
      the new shape
- [x] 224 -> 229 tests; all 60 steps still pixel-identical

Done when: a new view can be added by naming a panel and a node, not by changing
the layout model. ✅

## Stage 18 - the map view, and a fourth problem ✅

- [x] `MapView`: a map drawn as a table of rows (key, arrow, value), rows keyed by
      node id and moved with `layout`, an insert entering from the left
- [x] a lookup lights the row it found, from a parallel state array the plan
      declares, so the view knows nothing about the algorithm
- [x] a set is the same table with one declared column
- [x] `1. Two Sum` as the fourth problem: one pass with a map, 9 beats on the
      default input, its own worked examples and reference, `fetch: false`
- [x] `217. Contains Duplicate` as the fifth problem and the first real set:
      one column, header `member`, three members added, then the lookup that
      finds one lights that row
- [x] 229 -> 266 tests; all 60 steps of the earlier problems still
      pixel-identical; both new views checked by eye in dark and light

Done when: a problem whose whole idea is a map can be read without knowing what
a map is. ✅

## Stage 19 - a linked list, drawn as arrows ✅

- [x] `LinkedView`: nodes in a fixed row, arrows read from the trace, a null stub,
      pointers for `prev` and `curr`
- [x] a backwards pointer drawn over the top and down into its target, so a flip
      is visible as a shape and not as a colour
- [x] `206. Reverse Linked List` as the sixth problem

## Stage 20 - a queue that is the answer ✅

- [x] `933. Number of Recent Calls`: pings join at the back, the window empties
      from the front, and each departure is its own beat
- [x] the departure beat is conditional, so it never fires when nothing expires

## Stage 21 - a heap drawn as an array and a tree ✅

- [x] `HeapView`: cells with indices, arcs to 2i+1 and 2i+2, the rule printed on
      the root's arcs
- [x] the root in accent at every step, because the root is the answer
- [x] `215. Kth Largest Element` as the seventh problem

## Stage 22 - a search tree that drops half of itself ✅

- [x] a `pruned` node state on `TreeView`: the subtree the walk turned away from
      fades and keeps a dashed outline
- [x] the ordering rule on the picture: a faint smaller-left / bigger-right mark
      on every node, so the turn is readable without the note
- [x] `700. Search in a Binary Search Tree` as the eighth problem, seven beats on
      `[8, 4, 12, 2, 6, 10, 14]` looking for 6

## Stage 23 - a graph whose arrows disappear ✅

- [x] `GraphView`: nodes in columns by dependency depth, arrows from a course to
      what needs it, a badge with the remaining in-degree, and a ring on the
      frontier
- [x] the used-up edge animates out, so a prerequisite being satisfied is a line
      disappearing rather than a number changing
- [x] `207. Course Schedule` as the ninth problem: eleven beats, and the default
      graph carries a cycle so the leftover frame - the answer false - is the one
      you land on

## Stage 24 - a grid whose flood you can watch ✅

- [x] `GridView`: cells with a ruler on both sides, land filled and bordered
      against water that is an empty dashed square, so the two never blur together
- [x] the flood covers one cell per beat, in the letter tone, with the count only
      moving when the scan lands on land nothing has reached yet
- [x] `200. Number of Islands` as the tenth problem: twelve beats, three islands,
      the third of them a single cell

## Stage 25 - a tree that shows what a second insert costs ✅

- [x] `TrieView`: the character on the node, placement from the shape, so a shared
      prefix is one column and only a real branch opens the picture out
- [x] the word-end ring under the character, kept separate from the walk state, so
      `app` ending a word and `appl` not is a mark you can see
- [x] `208. Implement Trie (Prefix Tree)` as the eleventh problem: twelve beats,
      and the second insert says what it cost - `2 new nodes, 3 letters reused`

## Stage 26 - a grid that shows four cells trading ✅

- [x] `pairsSource` on the grid: one thin arc per trading pair, arrowed at the
      cell the value lands in, so a four-way swap is a visible exchange
- [x] the arcs bow away from the middle of the trading cells, so a ring's four
      arcs form the ring rather than crossing it
- [x] `48. Rotate Image` as the twelfth problem: eight beats on a 4x4, two rings,
      four swaps, and the matrix never leaves its own array

## Stage 27 - sets you can see ✅

- [x] `GroupsView`: one box per set, members as chips, a merge is two boxes
      becoming one
- [x] the edge that closes a loop marks its box and stops the walk, which is the
      answer rather than a note about it
- [x] `684. Redundant Connection` as the thirteenth problem: seven beats, six
      nodes, and the parent array in the panel with a pointer on each end

## Stage 28 - the first of the sixteen patterns: two pointers ✅

- [x] `125. Valid Palindrome` on the existing array view, with the two pointers
      as the pair being compared and the cells that do not count stepped over
- [x] the skips are the point: nothing is filtered out, so a space is walked past
      in its own beat rather than removed from the picture
- [x] no new view kind - the first of the sixteen to reuse one outright

## Stage 29 - binary search, with the rotation visible ✅

- [x] `33. Search in Rotated Sorted Array` on the array view: lo, mid and hi on
      the cells, the half that is still in order in the letter tone, and the
      discarded half faded
- [x] two beats per range - which half is sorted, then the discard - so the
      extra question this problem asks is a step rather than a sentence

## Stage 30 - sorting, with the merge visible ✅

- [x] `912. Sort an Array` on the array view twice: the two runs being merged in
      the letter and bracket tones, the scratch array below showing the merge
      being written before it is copied back
- [x] the beat is one merge, not one comparison, so what is watched is two runs
      that are each in order becoming one longer run
- [x] no new view kind - two arrays, which is what a merge actually is

## Stage 31 - recursion, and what the memo saves ✅

- [x] `509. Fibonacci Number` on 102's tree and 1's map: the full call tree as the
      canvas, the memo beside it, and a call the memo answers drawn as a node the
      walk never enters
- [x] the saving is the picture, not the sentence: the memo row is already there,
      the subtree stays faint, and the call count stops where it would have grown
- [x] no new view kind - a tree and a map, both already drawn

## Stage 32 - the call stack, drawn next to the tree ✅

- [x] `509. Fibonacci Number` gains the stack as a panel: a frame goes on at
      `enter` and comes off at `return`, with the depth and who it goes back to in
      the note
- [x] the descent and the unwind are both beats, so "down to the base case, then
      back up with the numbers" is what the walk shows rather than what the text
      says
- [x] the tree and the stack disagree on purpose: the tree is everything that
      happened, the stack is what is live

## Stage 33 - the stack alone, with the tree retired ✅

- [x] the tree is removed from 509: the call stack is the canvas, because the
      stack is what recursion is
- [x] a return names the value, the waiting frame it lands in, and what that
      frame still needs, so the unwind can be followed without holding anything
- [x] a memo hit pushes no frame at all: the answer lands in the caller and only
      the memo row moves, which is the duplicated work made visible
- [x] the tree stays in the project for 102 and the DFS pattern; this problem
      simply does not need it

## Stage 34 - backtracking, with the taking back visible ✅

- [x] `46. Permutations` on the array and the map: the path is the canvas, the
      arrangements found are a table keyed by the order they were found in
- [x] the cells a backtrack rewrote are the ones in the accent, so the taking
      back is shown rather than described
- [x] one beat per finished arrangement, which keeps six arrangements inside the
      beat ceiling

## Stage 35 - divide and conquer, with the crossing run visible ✅

- [x] `53. Maximum Subarray` on the array: the segment being solved in tone, its
      two halves in different tones, and the run that crosses the middle in the
      accent
- [x] the crossing is the beat, because the crossing run is the part of the
      recursion people leave out
- [x] no new view kind - the array, as the last four problems have used it

## Stage 36 - sliding window, the pattern that was skipped ✅

- [x] `3. Longest Substring Without Repeating Characters` on the array with a
      pointer on each edge of the window
- [x] the jump of the left edge is a beat of its own, and the map of last indices
      is the reason the jump is one lookup
- [x] no new view kind

## Stage 37 - dynamic programming, the table that remembers ✅

- [x] `62. Unique Paths` on the grid view, one beat per cell
- [x] two arrows into the cell being written: the recurrence made visible
- [x] no new view kind

## Stage 38 - greedy, one number carried forward ✅

- [x] `55. Jump Game` on the array view with a walk pointer and a reach pointer
- [x] the reach pointer leaving the walk behind is the greedy, made visible
- [x] no new view kind

## Stage 39 - breadth first, one layer a minute ✅

- [x] `994. Rotting Oranges` on the grid view with the queue as its own panel
- [x] a beat is a minute, so the layer is the unit the picture shows
- [x] no new view kind

## Stage 40 - depth first, and the stack it rides ✅

- [x] `112. Path Sum` with the input tree as the canvas and the call stack in a panel
- [x] every return names the value, the waiting frame and what that frame still needs
- [x] no new view kind: 102's tree and 509's stack

## Stage 41 - the answer remembered, the frame skipped ✅

- [x] `851. Loud and Rich` with the graph as the canvas and the call stack in a panel
- [x] a memo hit is a beat where nothing goes on the stack
- [x] no new view kind: 207's graph, 509's stack, the array for the answers

## Stage 42 - one beat per 1, or one per bit ✅

- [x] `191. Number of 1 Bits` with the row of bits as the canvas
- [x] two approaches: clear the lowest set bit, and read-and-shift
- [x] the chip row shows the difference in beats on the same number
- [x] no new view kind: the array with a tone and a pointer

## Stage 43 - half the digits is enough ✅

- [x] `9. Palindrome Number` with the digits as the canvas and rev built beside them
- [x] the loop stops when rev catches up, so the picture shows why it cannot overflow
- [x] no new view kind: two arrays and a scalar

## Stage 44 - a second stack carries the minimum ✅

- [x] `155. Min Stack` with the values and the minimums drawn side by side
- [x] every call is one beat, and min() is a read of the second stack
- [x] no new view kind: two stacks and a scalar

## Stage 45 - sixteen patterns, done ✅

- [x] `54. Spiral Matrix` with the grid as the canvas and the cursor lit
- [x] one beat per cell, and the turn happens where the way ahead is blocked
- [x] no new view kind: the grid, the array for the answer, a scalar
- [x] all sixteen patterns from the starter list are covered
