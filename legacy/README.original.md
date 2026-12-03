# LeetLens

Watch a solution run: real measured state, drawn step by step.

![The player on problem 394, light theme](docs/ai/screenshots/player-light.png)

The rule the whole thing is built around: **the plan decides presentation, the
code decides what is true.** A plan says which variables to watch, which view
draws each one, and what the note for each step should say. The recorder fills
that note from the values the code actually produced, so nothing on screen is a
value someone typed or a model imagined.

Each problem gets its own folder, its own views, one player, chips above it to
switch approaches where there is more than one, and an editable input that
re-runs the solution as you type. The run happens in a Web Worker, so a bad
input cannot freeze the page. No LLM and no validator yet - the code that runs is
the code in the folder, and every beat in it is measured, not imagined.

The list below is generated from the registry, so it cannot drift from the code.

<!-- problems:start -->

**33 problems, 39 approaches, 17 patterns.** Built from the registry by `src/demos/readme-block.ts`; rewrite it with `UPDATE_README=1 npx vitest run src/demos/readme.test.ts`.

- **1. Two Pointers** - 125 Valid Palindrome, 167 Two Sum II
- **2. Sliding Window** - 3 Longest Substring Without Repeating
- **3. Binary Search** - 33 Search in Rotated Sorted Array, 700 Search in a BST
- **4. Sorting** - 912 Sort an Array
- **5. Recursion** - 509 Fibonacci Number
- **6. Backtracking** - 46 Permutations
- **7. Divide and Conquer** - 53 Maximum Subarray
- **8. Dynamic Programming** - 62 Unique Paths
- **9. Greedy** - 55 Jump Game
- **10. Breadth First Search** - 994 Rotting Oranges, 102 Level Order
- **11. Depth First Search** - 112 Path Sum, 200 Number of Islands
- **12. Topological Sort** - 851 Loud and Rich, 207 Course Schedule
- **13. Bit Manipulation** - 191 Number of 1 Bits
- **14. Math** - 9 Palindrome Number
- **15. Monotonic Stack** - 739 Daily Temperatures, 84 Largest Rectangle in Histogram
- **16. Design** - 155 Min Stack, 933 Number of Recent Calls, 150 Evaluate Reverse Polish Notation
- **17. Simulation** - 54 Spiral Matrix, 48 Rotate Image
- **Before the patterns** - 1 Two Sum, 217 Contains Duplicate, 206 Reverse Linked List, 394 Decode String, 215 Kth Largest Element, 208 Implement Trie, 684 Redundant Connection

<!-- problems:end -->

## Run it

```bash
npm install
npx playwright install chromium   # once: the browser the smoke test drives
npm run dev      # http://localhost:5173
```

Other commands:

```bash
npm run check    # typecheck + lint + test + build + e2e (the gate)
npm run test     # the unit and component tests
npm run e2e      # every demo, every step, in a real browser
npm run build    # production build
npm run format   # prettier
npm run gates -- <id>   # the seven gates for one problem, e.g. 394
```

Requires Node 22.12 or newer.

## What you get

- **One canvas, a small rail.** The structure the code walks over is drawn large
  at the top (the string in 394, the array in 167, with the pointers on it); the
  rest of the state sits in at most two panels below it. A problem never shows a
  structure it does not use.
- **An editable input.** Type a new string, or new numbers and a target, and the
  run is rebuilt a moment later. Bad input shows a readable message and leaves
  the last good drawing in place; caps stop a runaway input instead of hanging.
- **Stacks are wells**: tall containers with full-width bars on the floor, the
  top bar marked, and a centred `empty` when nothing is pushed.
- **Trees and queues**: 102 draws the tree with node colours for unvisited,
  queued, visited and current, and the queue in the rail with a clear front and
  back.

- **The drawing owns the page**: the input as colour-coded tokens (digits,
  brackets, letters) with a legend, a big scalar card, and the two stacks
  labelled with their type.
- **A note bar** under the drawing with the sentence for this step, measured
  values highlighted, and a step counter (`7 / 11`) in the header.
- **The source panel is collapsed by default.** Open it to read the C# mirror of
  the solution; the line that just ran is highlighted.
- **Twelve view kinds**: an array with pointers that travel between cells (two at
  once in 167), stack wells whose push and pop animate, a queue, scalar cards that
  pulse when their value changes, a tree, a graph, a grid, groups, a trie, a heap,
  a linked list and a key/value map. A problem picks from these; none of them is
  special-cased for one problem.
- **Controls**: a glowing Next, previous, auto-play with a speed control, reset,
  a scrubber, and keyboard shortcuts (arrows step, space plays, home/end jump, r
  resets).
- **Light and dark** themes that follow the device, reduced-motion support,
  designed loading, empty and error states.
- **Mobile** layout: code and drawing stack.

![Dark theme](docs/ai/screenshots/player-dark.png)

## How it fits together

```
src/demos/<problem>/<approach>.ts  one SOURCE string with // @step markers + views
        |
src/lib/trace/                 runs that source, measures line, note, tagged vars
        |
src/lib/plan.ts                adds presentation: views, ids, title
        |
src/player/Player.tsx          step index, keyboard, timing
        |
src/components/ViewSpecRenderer.tsx -> the twelve views (array, stack, queue, ...)
```

Nothing under `src/components` or `src/player` mentions a problem or a variable
name. Every name on screen comes from the plan.

## Adding a problem

1. Copy a problem folder under `src/demos/` and change the input, the approach
   and the view list. Record a step where something worth seeing happens.
2. Put a `// @step <name>` line where a beat happens and name the variables to
   capture in `WATCH`. The line number is read off the text; never hardcode it.
3. Add the folder's `demo` to `src/demos/index.ts` and its id to
   `src/demos/patterns.ts`. A second approach in the same folder is one more file
   plus one more entry in `approaches`.
4. Run `npm run gates -- <id>`: contract, execute, differential, examples,
   markers, goldens and the C# panel, one line each. Record the goldens on purpose with
   `UPDATE_GOLDEN=1`, then read the diff before committing it.
5. Regenerate the README list with
   `UPDATE_README=1 npx vitest run src/demos/readme.test.ts`.

If that needs a change inside `src/components` or `src/player`, the abstraction
is wrong - say so rather than special-casing it.

## Docs

- `AGENTS.md` - the rules for anyone working here (start here).
- `docs/ai/` - project, architecture, contract, components, UI guidelines,
  conventions, decisions, roadmap, testing, glossary, log.

## Not here yet

A validator that checks a plan against its source beyond the gates, and LLM plan
generation. The C# panel is a mirror of the executed source, read and not run.
The roadmap in `docs/ai/ROADMAP.md` has the order and the "done when" for each.

## Adding a problem from the browser (dev only)

Put the keys in `.env.local` at the repo root (git-ignored; `OPENCODE_API_KEY=`, `GEMINI_API_KEY=`, `GROQ_API_KEY=`, any you do not have can be left out), or export them. Run `npm run dev` and open `/#/generate`. The process environment wins over the file.
Type the number and title, paste the statement, propose, pick approaches, confirm
the examples against the problem page, and run. The keys stay in the dev server;
the browser never sees them. To try the screen without spending credit, start the
dev server with `GENERATE_REPLAY=<recording.json>`. The screen is not in the build.
