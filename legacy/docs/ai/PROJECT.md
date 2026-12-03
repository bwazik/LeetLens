# PROJECT

## Goal

Make a LeetCode solution watchable. Given a solution and a set of recorded
steps, draw the real state of the run: the array being walked, the stacks being
pushed and popped, the scalars changing, with the current line highlighted and
one sentence explaining what just happened.

The long-term pipeline is: problem statement -> plan (an LLM decides
presentation) -> execution (code measures state) -> trace -> renderer.

## What exists today

A starter slice, end to end, for three problems, two of them with two approaches:

- `src/demos/decodeString394/`: 394. Decode String, with two approaches -
  `stack.ts` (two stacks, 11 beats) and `count-build.ts` (count the size from
  the right, fill a buffer of that size from the left, no stack, 10 beats).
- `src/demos/twoSum167/`: 167. Two Sum II, the test of the abstraction, with two
  approaches - `two-pointers.ts` (both ends inward, 11 beats) and
  `brute-force.ts` (every pair, 16 beats on the same input).
- `src/demos/tree102/`: 102. Binary Tree Level Order Traversal, the third shape:
  the tree is the canvas and the rail holds the queue and the level being
  collected. One approach, so it draws no chip row.
- `src/shell/VisualizerShell.tsx`: the problem chips, the editable input, the
  `Approach` chips when a problem has a choice, and the player. Every plan is
  plain data; the player is remounted on a rebuild or an approach switch so it
  starts at step one.
- A layout rule: one canvas (the structure being walked) drawn large, and a rail
  of at most two panels for the rest. Declared per plan, enforced by a test.
- A player: code panel with the active line, views, step note, previous / next /
  auto-play / reset, a scrubber, a step counter, keyboard shortcuts.
- Five views: array with travelling pointers, stack (a well, push/pop
  animated), scalar card (pulses on change), tree (fixed layout, status
  colours), queue (front/back, sliding items).
- Light and dark themes that follow the device, reduced-motion support,
  designed loading / empty / error states.
- 156 tests plus a browser smoke test: every plan's answers, the contract checks (including that every step
  has a C# line mirroring it), the layout rule, one-pointer-per-step for 167,
  no-double-queue and no-overlapping-nodes for 102, input validation and caps,
  live re-tracing, the stack well, change detection, and the player's controls.

## Out of scope (explicitly, for now)

- **No LLM.** Nothing calls a model. Plans are hand-written files.
- **No validator.** Nothing checks a generated solution against test cases.
- **No worker.** No code is executed at runtime; the trace is built at import
  time by our own code.
- **No backend, database, auth or deployment.**
- **Two problems, three views.** Grid, linked list and tree views are not built.
- **JavaScript only**, single-function problems only.

## Current status

Working and verified: `npm run check` passes (typecheck, lint, 93 tests, build, 3 browser tests),
the dev server runs, and the screenshots in `docs/ai/screenshots/` were taken
from the running app: 394 and 167 at step 7 of 11, 102 at step 7 of 12, on
desktop dark and light plus 390px viewports. Each new problem needed a new view
kind only when it introduced a new shape (tree, queue); see `DECISIONS.md`.

## Next, in order

See `ROADMAP.md`. The second problem is in, and it held: the only renderer change
was turning the array's single pointer into a list. The next honest step is a
grid view, which is the first genuinely new drawing.
