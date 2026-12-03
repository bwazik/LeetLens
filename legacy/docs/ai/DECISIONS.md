# DECISIONS

Newest first. Date, decision, reason. If a decision is reversed, add a new entry
rather than editing the old one.

## 2026-12-03 - the dev server is told what the generator wrote, instead of waiting for its watcher

A problem that had been generated and registered was missing from the home page until
the dev server was restarted. The page is built from `PROBLEMS` in
`src/demos/index.ts`, and the dev server keeps the transformed copy of every module it
has served, dropping it when its file watcher reports a change. A registration writes
that file from inside the dev server, and a watcher can miss a write its own process
made (Windows is where it did), so a reload still handed the browser the registry from
before the change.

The route that changes the files now says so: `onMutated` names them, and the plugin
drops the module graph and, where a page is waiting on it, sends one full reload.
`scripts/generate/home-page.test.ts` turns the watcher off and pins both halves: without
the invalidation the second read is the registry from before, with it the new folder is
in `PROBLEMS`.

Two things the same bug exposed, both fixed here:

- The reload a registration causes arrived before the screen could show the outcome, so
  a successful run looked like nothing happened. The job's id is kept in sessionStorage
  and collected on mount, the way a removal's id already was.
- A run that passes without a pattern deliberately stops short of the registry
  (`2026-12-02`), which leaves a folder nothing lists: it cannot appear on the home page,
  and a second run is refused as already here. The outcome now says that in those words
  and offers the one click that registers it (`POST /__generate/register`), which then
  opens the home page.

## 2026-12-02 - three small things a sixth view needs, added before it

The layout was a canvas plus a rail of arrays, which is a pair pretending to be a
list: a new view would have had to be wedged into "the second rail panel". It is
now `layout.panels`, an ordered list of `{ id, views }`, and `Player` draws them
in that order. Nothing moves on screen - all 60 steps are pixel-identical - but
where a panel sits is now the plan's decision and a third panel is a data change
rather than a renderer change.

Two things a map or set view needs and no view owned yet:

- **Identity per view.** `identity: "slot" | "value"`. A stack's cell is its
  position; a set member is its value, and it must keep its id when the row above
  it disappears. The default stays "slot", so nothing that exists changes.
- **A node protocol.** `ViewNode { id, label, detail?, state? }` plus
  `toNodes(value, state)`, which turns a Map into one node per key (the value as
  the detail) and a Set into one per member, with a per-node state taken from a
  parallel array. Three fields, because that is all a map row, a set member and
  later a graph vertex have in common; a view that needs more can extend it.

Written before the view rather than during it, so the view is about looking right
instead of inventing a data shape while it is being drawn.

## 2026-12-02 - the worked examples are a gate of their own

The differential gate compares a solution to a reference, and both are written by
the same hand - today mine, later a model's. A wrong solution and a wrong brute
force that share the mistake agree with each other on every random input and pass.
So each problem now carries its own worked examples (`examples.ts`: field values
and the answer they must produce, at least one), and a sixth gate runs every
approach against them. The examples are short input/output pairs, which the
statement rule allows in the folder; the prose of the statement is still only
linked and hashed. `scripts/gates.test.ts` holds the case that motivated it: one
line off in the source and in the reference passes the differential gate and
fails the examples gate, with the sentence naming what the example says.

## 2026-12-02 - both shapes are versioned and checked where they cross a line

`PLAN_SCHEMA` and `TRACE_SCHEMA` now live in `src/lib/schema.ts` as zod schemas
written against the same types the code uses, and they are checked at three
places: the plan on arrival from the worker, the request on arrival in the
worker, and a stored golden before it is compared to a fresh run. The alternative

- trusting our own worker - is the assumption that fails quietly: a plan missing
  one field draws a blank panel and no test notices, and a golden from an older
  schema compares apples to oranges. A failure is a sentence naming the field
  (`the plan does not match version 1 at views.0: ...`), not "invalid".

zod, not a hand-written checker, because the schema is the kind of thing that
gets edited and a library already gets the recursive cases right. `zod/mini` and
not full `zod`, measured on the built app: the entry chunk went 69.6 -> 97.6 kB
gzip with full zod and 80.1 kB with mini, and the worker 19.4 kB gzip against
37.8. The cost of the check is about 10 kB gzip on the first load and 9 kB in the
worker, which is the price of not trusting a value that crossed a thread.

## 2026-12-02 - each problem carries a provenance record

A problem folder now has a `provenance.ts`, and `DemoSpec` requires it, so a new
problem cannot arrive without saying where its words came from: a link to the
statement, a hash only once somebody has fetched and read it, `examples: "written
here"`, one entry per approach, and the date the gates last passed. The record is
data, so `src/demos/provenance.test.ts` can hold every problem in the registry to
it, and can refuse any field long enough to hold a paragraph of somebody else's
prose. That is the rule from the statement-hash entry above, made checkable
instead of remembered.

## 2026-12-02 - a container's id is the slot it was recorded in, not the object

Ids came from a `WeakMap` keyed on the object in memory, so a container's id
depended on which object happened to be tagged first, and an array rebuilt on
every beat (a watch expression, a `map`) arrived with a new id each time. That
last case was patched in the runner by keeping the previous array and writing
the new values into it - the recorder mutating a value the solution owns, so the
drawing could have a stable id. Ids are now the slot the value is recorded in:
the variable's name, then one segment per step down (`queue`, `board.2`). The
runner keeps nothing between beats and writes into nothing. Two consequences
worth naming: the same source and input always produce the same ids, which is
what makes a stored golden comparable rather than merely similar; and the same
object reached through two names gets two ids, which is what the two drawings
want anyway. `TRACE_SCHEMA` went 1 -> 2, all ten goldens were regenerated, and
the diff is ids and the schema number only - no step, note or value moved. All
60 steps of the five approaches are pixel-identical to the build before it.

## 2026-12-02 - a plan is built when it is asked for, in a worker

Every approach used to build its plan at module load, so opening the page ran
five solutions before the first frame, on the main thread, whether or not anyone
looked at them. Now nothing is built at import (`src/demos/lazy.test.ts` holds
that: importing the registry compiles zero sources, one build compiles one), and
the build happens in `src/shell/plan-worker.ts`. The page posts a problem id, an
approach id and the field values - never a source string - and gets a finished
plan back, so the worker is also the boundary that keeps code from flowing into
the page. Cost, measured on the built app: first canvas 420/383/372 ms before,
413/403/400 ms after, three runs each; the worker chunk is 33.6 kB raw and
duplicates the demo modules the shell already has, which is the price of running
a solution off the main thread. The first frame now has no plan in it, so the
shell shows the loading state for one round trip; all 60 steps and all five open
listings are still pixel-identical to before. A build that never returns is
stopped at 4 s with the same sentence the gates use, and the last good drawing
stays on screen.

## 2026-12-02 - a beat's line is the parser's answer, the scanner only mirrors it

The line a beat highlights used to be derived from indentation: count the
leading spaces, assume four per level, walk up until a line with a brace. It
worked on our own files and would have been wrong on the first listing that used
two spaces, a one-line `if`, a `}` followed by `else` on the same line, or a
comment above a statement. Now `src/lib/trace/markers.ts` tokenises the source,
finds each marker's enclosing brace block, and takes the last statement that
starts in that block or an ancestor; the gates recompute the same thing from a
TypeScript syntax tree (`expectedMarkerLine`) and fail if the two disagree. Both
answers agree on all 31 markers of the three problems and no golden moved, which
is the evidence that the rewrite changed the rule and not the drawings.

## 2026-12-02 - the gates run the source in a sandbox, never on the main thread

`npm run gates` executes `SOURCE` in `node:vm` with a wall clock (1000 ms) and a
beat ceiling (500), so a solution with an endless loop comes back as one sentence
instead of a hang: `did not finish within 1000 ms, which is an infinite loop or
worse`, or `the run passed the step ceiling of 500 beats, so it is not
drawable`. A loop with no beat in it stops at the clock; a loop that beats
forever stops at the ceiling, and both are tested with deliberately broken
sources. `node:vm` is not a security boundary - it shares the process - so this
is about a wrong solution not taking the terminal with it, not about running
hostile code. Anything that has to survive hostile code goes to a worker or
QuickJS-wasm (stage 6 of the roadmap), and the gates will keep the same two
limits when it does.

## 2026-12-02 - the 5-16 beat bound is a policy over an architectural limit

5-16 beats is a rule about what a person can follow on one screen, not a
property of the tracer: the recorder will happily record a thousand beats. It is
kept because every approach that broke it was worse to watch, and it is enforced
by the `contract` gate so it cannot drift in quietly. Where it breaks, on
purpose: tabulation DP needs one beat per cell and a 6x6 table is already past
16; backtracking needs a beat per choice and per undo, so permutations and
N-Queens go past it before the third row. The real answers, when those problems
arrive, are chapters - split one solution into several plans of 5-16 beats each,
in order, each with its own golden - or step-over, one beat that covers a whole
iteration with the count said in the note. Neither is built; the bound is not
raised, and it should not be, because a 40-beat plan is not a longer explanation,
it is an unread one.

## 2026-12-02 - recursion needs stack frames, and probably a sixth view

The tracer records the values in one scope. A recursive solution has many, one
per call, and the interesting picture is the stack of them: which frame is
running, what each one holds, what is unwound on the way back. So recursion needs
frames in the trace, watches bound to a frame rather than a name, and probably a
sixth view to draw the stack. That is written down rather than built: until it
exists, a recursive problem stops the pipeline with a report saying it needs
frames, instead of inventing a picture that shows the wrong thing. The queue for
the sixth view already carries the ordered panel list and the node protocol it
will need.

## 2026-12-02 - a statement and its examples are hashed and linked, never committed

The problem text and the examples on LeetCode are not ours to publish. A plan
keeps a hash of the statement and a link to it; the words the page shows are
written by us, about the same problem, and the examples in the fields are our own
inputs. Fetching a statement is a manual step, and a fetched statement is
untrusted input: it is read by a person before anything is committed, because it
can carry instructions as easily as it can carry a paragraph. The gates cannot
check this - no test can tell a copied sentence from a written one - so it stays
a review step with a name attached.

## 2026-12-02 - the trust boundary: what a model may draft, what a person decides

A model may draft the notes, choose the view from the allowed menu, and write the
brute force that the differential gate compares against. A person chooses the
beats, judges whether the picture explains the code, and reviews every golden
diff. The line is there because the parts a model is good at are checkable - a
note either resolves against the measured values or it does not, a view either
exists in the menu or it does not, a brute force is either right on the random
inputs or it is not - while the parts that make the thing worth watching are
judgements about a reader, and a golden diff is a change to what somebody will
see. Nothing on the model side is trusted to be right; it is checked. Nothing on
the human side is automated, because there is nothing to check it against.

## 2026-12-02 - the measured engine is JavaScript, the displayed source is C#

The owner wants to read C# and does not run .NET locally; the visualization is
the point. So the panel shows a C# rendering of the same solution, statement for
statement, while the steps are measured by running the JavaScript. Every C# line
carries a `// @js:<n>` marker naming the executed line it mirrors; the panel
strips the marker and highlights the mirror of the line that just ran, so the
shown source is always in step with the state on screen. A test fails if any
recorded step has no C# line mirroring it. Nothing is labelled as fake because
nothing is: the numbers come from a real run of the same algorithm.

## 2026-12-02 - accent is cyan, digits amber

The owner first asked for LeetCode orange as the accent, then changed his mind
and asked for cyan back. Primary button and active state are cyan (`#22d3ee`
dark, `#0e7490` light). Token colours are separate and stay distinct from the
accent: digits amber `#ffa116`, brackets blue `#7ea6f0`, letters green `#4ec9b0`.

## 2026-12-02 - dark is the default theme

` :root` holds the dark tokens and `prefers-color-scheme: light` overrides them.
Light is still a first-class theme (same tokens, AA-checked), but the default
reading is dark.

## 2026-12-02 - one initial commit for the handoff

The owner asked for a zip with the git repo initialised and exactly one initial
commit so it can be pushed to his own repository. The "small commits" rule in
`AGENTS.md` starts from the next session.

## 2026-12-02 - TypeScript 5.9.3, not 7.0.2

`npm view typescript version` returns 7.0.2, but `typescript-eslint@8.74.0`
declares `typescript: ">=4.8.4 <6.1.0"`. Using TS 7 would mean shipping a lint
setup that cannot parse the code. Pinned 5.9.3 and recorded it here; revisit when
typescript-eslint widens the range.

## 2026-12-02 - `motion` package instead of `framer-motion`

Both are at 14.14.0. `motion` is the current name; imports come from
`motion/react` per the official quick start. Nothing else changed.

## 2026-12-02 - Tailwind v4, CSS-first

No `tailwind.config.js`: the `@tailwindcss/vite` plugin plus
`@import "tailwindcss"` is the supported setup. Utilities are used for layout
only; the visual system is CSS variables plus component classes in
`@layer components`, so the design is readable without knowing Tailwind and
utilities can still override it.

## 2026-12-02 - layoutId within a container, not across containers

The array pointer and the stack top ring are single elements with `layoutId`, so
they travel between cells and between slots. A value flying from a scalar card
into a stack was rejected: on a push step the card and the stack both show the
same value in the same frame, so a shared-element flight would require hiding one
of them and would misreport state. Travel inside a container is real and honest;
travel between two simultaneously-visible truths is not.

## 2026-12-02 - playback end is derived, not set from an effect

`isPlaying = playing && !atEnd`. React's `set-state-in-effect` rule (react-hooks
v7) rejects the alternative, and derived state avoids a cascading render.

## 2026-12-02 - multi-keyframe pulses use a tween

Motion 14 throws `Only two keyframes currently supported with spring and inertia
animations` for `scale: [1, 1.06, 1]` with a spring. `useMotionConfig` exposes a
`pulse` tween for those; springs stay for two-keyframe transitions.

## 2026-12-02 - the demo is code-split

`App` lazy-loads `DemoPlayer`. This is not micro-optimisation: it is what makes
the loading state real instead of a fake timer.

## 2026-12-02 - a tree is laid out from its shape, once

Node positions are computed from the structure (in-order x, depth y) and
memoised on the shape, never on values or statuses. A run changes colour, not
geometry, so a node must not move while steps play. In-order x also guarantees
no two nodes share a column, which is the whole overlap story. A tree wider than
its panel scales down to 0.65, then scrolls.

## 2026-12-02 - one canvas, a small rail

The owner could not follow the drawings because everything competed for the same
attention. The rule now: one primary canvas (the structure the code walks over)
drawn large, and a rail of at most two auxiliary panels for the state that is not
the canvas. It is a plan-level field (`layout.canvas`, `layout.rail`), so the
renderer picks the layout from data and never checks which problem it is. A view
named nowhere is not rendered, so an unused structure costs no space.

## 2026-12-02 - a stack is a well, not a row of pills

Small pills in a row read as a chip list, not a stack. `StackView` now draws a
fixed-width tall container with full-width bars on its floor: height is visible,
the top bar is marked, an empty stack keeps its size with a centred `empty`, and
push/pop move a bar in and out with the spring. Width lives in CSS, not in the
plan, so every well is the same width and a pair lines up.

## 2026-12-02 - typed input rebuilds the plan, and keeps the last good one

The input bar is generic (`DemoField[]` from the demo spec) and the rebuild is
debounced by 250ms. A failed build only sets an error message: the previous plan
stays on screen, so a half-typed string never blanks the drawing. Caps
(`MAX_INPUT`, `MAX_STEPS`, `MAX_REPEAT`, `MAX_OUTPUT`, `MAX_NUMBERS`) live in the
demo file next to the algorithm they protect, because only it knows what is
expensive. The player is remounted on each successful build, so a new trace
starts at step one without a reset effect.

## 2026-12-02 - a pointer is a list, not a special case

Adding 167 (two pointers on one array) is the test of the abstraction. The array
view already drew one pointer; the fix was to make that a list of
`{ name, indexSource }` rather than to add a "two pointers" mode. Each label
carries its own `layoutId`, so both travel independently, and labels sharing a
cell sit side by side. No view kind was added, and 394 only had to wrap its one
pointer in a one-item array.

## 2026-12-02 - the header quotes text inputs only

The header used to hardcode quotes around `input` and `result`, which is right
for 394 (`"2[abc]3[cd]ef"`) and wrong for 167 (`[1, 3, 5, 8, 11, 15]`). `Plan`
now carries `quote?: boolean`, default true; 167 sets it false. A display flag,
not a problem check.

## 2026-12-02 - the problem switcher lives in the demo layer

`DemoPlayer` holds the chip row and the list of plans; `Player` still takes one
plan and knows nothing about the others. Switching remounts the player by key,
which resets the step and the code toggle for free instead of adding a reset
effect.

## 2026-12-02 - no validator, no worker, no LLM

Owner's instruction for this stage. The trace is produced by our own code at
import time. The Worker rule stays in `AGENTS.md` for when execution lands.

## 2026-12-02 - the displayed source is the executed source

A demo kept `CODE` as a list of strings and called `rec.step(line, ...)` with a
line number looked up by hand, so the code on screen and the code that ran were
two copies that could drift, and the number was manual. Now a demo has one
`SOURCE` string; a `// @step <name>` line is a beat. `runProgram` compiles that
string with each marker replaced by a capture call, and shows it with the marker
lines removed, so `plan.code` is the source that ran minus six comment lines. A
beat's line is read off the text (nearest statement above the marker at the
marker's own indentation or shallower), so no demo passes a line number. The C#
panel keeps its `// @js:<n>` mirrors, now pointing at displayed lines.

## 2026-12-02 - the watch list records undefined instead of throwing

`WATCH` names the variables captured at every beat; each is read through a thunk
inside a try/catch, so a name that is not in scope yet (`pushedNum` before the
first bracket, a `const` in its temporal dead zone) records `{t:"undef"}` instead
of throwing. The demo no longer decides per beat which variables exist.

## 2026-12-02 - a golden trace, and a real browser on every step

`src/demos/__golden__/decodeString394.trace.json` is the recorded trace of 394,
compared step for step on every run and versioned by `TRACE_SCHEMA`, so a changed
`Step` shape fails loudly; regenerating is deliberate (`UPDATE_GOLDEN=1 npx
vitest run src/demos/golden.test.ts`). `e2e/smoke.spec.ts` walks every step of
all three demos forward and back in Chromium, failing on any console error, any
console warning (React's duplicate-key warning is one) and any page error;
`npm run check` includes it.

## 2026-12-02 - 102's C# panel has one duplicate mirror line

The smoke test asserts exactly one highlighted line per step for 394, and only
"at least one" for 167 and 102: 102's C# display has two lines marked `@js:4`, so
two lines light up at some steps. 394 is the demo reworked in this stage; the
other two get the same treatment when their turn comes, so the test records the
gap instead of hiding it.

## 2026-12-02 - a watched value may be computed, and keeps its identity

167 draws two things the algorithm does not keep: which cells the window has
passed, and the answer so far. The old demo mutated both by hand between
statements. Now `WATCH` accepts `{ name, expr }`, evaluated in the algorithm's
own scope at every beat, so the source stays the algorithm and the drawing-only
values are declared once. A derived array is adopted: the next beat writes its
items into the same array, so the view keeps one id and animates instead of
remounting. The answer is `sum === target && l < r && numbers[l] + numbers[r]
=== target ? [l + 1, r + 1] : []`; the `sum` guard keeps it empty before the sum
is computed, and the one case it cannot see is a target of 0 at the start beat,
where `sum` is still 0 by declaration.

## 2026-12-02 - 167 moved to one source string, and two beats share a line

167's `CODE`, `L()` and per-beat `vars` are gone; `SOURCE`, `WATCH` and `NOTES`
replace them, with the same 11 beats and the same notes byte for byte (the
less/more wording comes from a derived `side`, so both `compare` markers share
one template). Two visible things moved, both because the old demo drew state
that has no line in the algorithm: the answer card shows the pair at the `found`
beat instead of one beat later, and the C# highlight lands on the line that
decided - `if (sum < target) {` for a comparison, `let sum = 0;` for the start
beat, `if (sum === target) {` for the return. Putting those back would mean
adding statements to the algorithm and lines to the C# panel, which is frozen.

## 2026-12-02 - 102's status is read off node identity, and a beat may be conditional

The tree view needs three things per node - queued, popped, current - and the
algorithm holds none of them as an array. They are now derived at capture time
from `queue`, `levels` and `level`: a node is queued when it is in the queue,
popped when it falls inside the first `levels.reduce(...) + level.length` nodes
of a breadth-first walk of the graph, and current only at the `pop` beat. Values
play no part, so two nodes holding the same number stay distinct. The walk is
rebuilt from `root` and the arrays the tree draws come from `context`, which is
why `runProgram` grew a `context` and why a same-object array is no longer
emptied and refilled.

The beat that pushes a node's children has nothing to say when the node is a
leaf, so `// @step push-children if node.left || node.right` makes that beat
conditional. Without it the beat fired for leaves too, with an empty `pushed`
list.

Three C# lines moved, for the reason 167's did: the beat now sits on the
statement that ran. `push-root` highlights `var level = new List<int>();` (mirror 5) instead of the two queue lines that shared `@js:4`; `pop` highlights
`level.Add(node.val);` (9) instead of `var node = queue.Dequeue();` (8); `done`
highlights `while (queue.Count > 0) {` (7) instead of `return levels;` (19). No
beat points at line 4 any more, so every step highlights exactly one line, and
the smoke test asserts that for 102 as well.

## 2026-12-02 - the C# listing is pinned against a stored copy

The panel is display-only, so nothing noticed an edit to it: a changed character
in the C# text passed every test, and the panel could drift from the run it
mirrors without a word. `src/demos/display.test.ts` now compares each demo's
`display.code` against `__golden__/<demo>.display.txt`, line by line, failing
with the demo id and the line number ("demo 167, line 2"). It is a guard, not a
change to the panel: the listings are the same text as before. Regenerate on
purpose with `UPDATE_GOLDEN=1 npx vitest run src/demos/display.test.ts`.

## 2026-12-02 - an approach is a run, not a label

Two problems now have two solutions each. The chip row is called **Approach**
(the reader's word, not "solution", not "variant"), and the row is drawn only
when a problem really has a choice, so 102 has no row at all rather than a row of
one. Switching rebuilds immediately and remounts the player: step 1, paused,
typed input kept. The sentence under the chips names the selected approach, its
beat count for the input on screen, and its cost, because "11 steps vs 16" is the
whole reason to show two approaches side by side. Each approach owns its source,
notes, C# listing and goldens; the problem folder owns the input and the list.

## 2026-12-02 - an edit to the listing is scratch, and the bar says so

The panel stays display-only: nothing runs the text, nothing saves it, and no
storage or network is involved. What it gained is a place to type. The rules that
make that safe to offer:

- Editing happens in place, behind a small toggle, with the line numbers and the
  current-step highlight kept. No modal, no second copy of the listing.
- An edit is **scratch**, and the bar says `scratch, not saved, a reload loses
it` for as long as any line differs from the committed listing, in the danger
  tone, naming the reload in the same breath. The marker is outside the open
  toggle, so it stays visible when the panel is closed and after a rebuild.
- The changed lines are marked in place: a red gutter and tint on the line, a dot
  after its text. The bar also counts them (`1 line changed`), which is the
  at-a-glance answer while the panel is closed.
- Typing a line back to what it was ends the scratch state by itself: the marker
  goes when the last difference goes, because the marker means "differs", not
  "was touched".
- The edit is held above the player, keyed by the listing it was typed over. A
  rebuild that leaves the listing alone keeps it; another approach drops it
  instead of re-attaching it to lines it was never about.
- Copy writes the demo file's own array literal (`toFilePayload`), so pasting it
  back is one action and the diff is the edit, not the quoting. Reset returns the
  committed listing and takes the marker with it.
- An edit that drops an `@js:` marker gets a warning: the pasted listing would
  stop highlighting that line. The copy is not blocked, because a marker is
  something he may want to move on purpose.

## 2026-12-02 - the copy follows Prettier's quote rule

`quote()` picks double quotes unless the line holds more double quotes than
single ones. That is Prettier's rule, and it is the rule the demo files are
already formatted with, so `toFilePayload` reproduces `const CSHARP = [...]` byte
for byte - verified against the five files, not assumed. A copied listing that
differed by a quote mark would be a diff the reader has to read for no reason.

## 2026-12-02 - a map is a table of rows, and its shape is declared

The reader has not used a set and cannot picture one, so the drawing has to teach
the structure before it can illustrate an algorithm. A table of rows - key,
arrow, value - was chosen over a bubble-and-arrow diagram because a table shows
the two things that matter without any prior knowledge: a row is one entry, and
rows accumulate. An insert makes a row appear; a lookup lights the row it found.
Those are the only two moves the view draws, and they are the two the reader has
to own.

A set is the same table with one column, and the header says `member` instead of
`key`/`value`. Drawing a set as a different object would mean learning two
shapes; drawing it as the same object with a column missing means the difference
is the whole lesson.

The shape is a declared field on the view (`shape: "map" | "set"`), not something
the view reads off the nodes. Inferring it from "the nodes have no values" is
wrong exactly when the map is empty: the first screenshot of `1. Two Sum` showed
the empty map labelled `MEMBER`, because an empty array satisfies any "every
node has no detail" test. An empty map is still a map.

The per-row state comes in as a parallel array (`statesSource`), one entry per
row in the map's own order, and the view maps it onto the nodes. The alternative

- the view knowing that a lookup is happening - would put the algorithm inside
  the drawing. With the parallel array, the view's whole contract is "row i is lit
  when state i says hit", and any problem can light any row.

## 2026-12-02 - the model step starts, behind one interface

The earlier "no validator, no worker, no LLM" entry covered the stage before it.
The owner has since asked for the LLM step to be built, as a command-line tool
and not a service. The first piece is the provider chain in `scripts/llm/`: one
`LlmClient.generate` interface, an adapter per provider, and a chain that tries
OpenCode, then Gemini, then Groq's two models. A rate or quota failure and a
service failure both move to the next tier; when all fail, one error lists each.
Reply shapes are reduced to plain text (OpenCode's parts list keeps only text
parts, Groq's reasoning field is dropped, Gemini thought parts are skipped).
Keys come from the environment only and are never written to the repo; the
model IDs are config. `npm run llm:smoke` makes one live call per tier.

## 2026-12-02 - the generator writes into a folder, in a child process, and enters the registry last

`npm run generate -- run` asks the model for a problem folder's files, writes
them next to a provenance file and an examples file the pipeline writes itself
(a person confirms the examples against the problem page; the model never
writes them). The gates then run in a child process with an empty environment
and a time limit, because the folder is model-written code that executes when it
is imported, and the process that holds the keys must not be the one importing it.
Beyond the seven gates there is a mutation check: single-operator and
single-number breaks of each solution have to be caught by the execute,
differential or examples gate, so a reference and examples that let a broken
solution through are called out. A failed try is sent back to the model with the
gate messages, at most twice more. A failed run deletes its folder and goldens
and never touches `index.ts` or `patterns.ts`. On a pass the provenance record
gains the model, a hash of the prompt, the try count and the gate line, and the
registry is edited only when a person has named the pattern. Scope is checked in
code after every write: a new changed path outside the problem's folder, its
goldens and the three registration files ends the run. The command spends
credit only with `--live-go-ahead`, which is for after the owner has said go;
with `--replay <file>` it answers from a recording.

## 2026-12-02 - the generate screen is a dev-only Vite middleware, and keys stay on the server

The whole flow (problem, propose, pick, confirm examples, run, outcome) has a
screen at `/#/generate` on the dev server. It is not a separate server: a Vite
plugin with `apply: "serve"` mounts `/__generate` on the dev server, so it does
not exist in `vite build`. The plugin reads `OPENCODE_API_KEY`, `GEMINI_API_KEY`
and `GROQ_API_KEY` from the dev server's own environment and runs the same chain
and pipeline as the CLI. The browser sends problem data only: no key goes into
the client source, a URL, a request or a response, and every outgoing string is
scrubbed of the key values. The endpoint answers only the same machine (loopback,
a local Host, same-origin, a custom header, JSON), allows one run at a time, and
in live mode refuses unless the go-ahead box was ticked. `GENERATE_REPLAY=<file>`
answers from a recording and spends nothing. `scripts/check-bundle.mjs` runs
after the build and fails if `dist` holds a key name or shape, the route, or the
screen. The proposal now carries the input field names and draft examples, which
the person edits and confirms before the run.

The dev server also reads the three keys (and `GENERATE_REPLAY`) from an untracked `.env.local` at the repo root; the process environment wins, a missing file is empty, and `.gitignore` already covers it (a test runs `git check-ignore`). `check-bundle` also fails if any value held in `.env.local` appears in `dist`.

## 2026-12-02 - the write reply is plain file blocks, not JSON

The first real run failed three times with "Unterminated string in JSON". The raw
reply had not been kept, so the cause could not be read back. The contract was
the weak point either way: one JSON object holding whole TypeScript files needs
every quote, backslash, backtick and newline escaped, and a single slip, or a
cut-off at the token cap, kills the run. The model now writes each file as a
block (`=== FILE: name.ts ===` ... `=== END FILE ===`) with the code as it should
be saved, so there is nothing to escape. Text around the blocks and a code fence
around one file are tolerated; an unclosed block means the reply was cut off. The
adapters report the finish reason, and a `length` stop tells the model to write
shorter files. Every raw write reply is kept in `.generate-debug/` (git-ignored,
with provider, model, finish reason, max_tokens and size), and a failure message
names that folder. The per-request provider timeout is `REQUEST_TIMEOUT_MS` in
`scripts/llm/providers.ts`, now five minutes; the gate child-process limit is
unchanged.

## 2026-12-02 - answers are compared by value, and a repeated failure stops the retries

The examples gate compared the solution's result and the example's answer as raw
strings, so a correct solution failed when the two spelled the same list
differently (`o,l,l,e,h` from String(), `["o","l","l","e","h"]` in the example).
`src/lib/answer.ts` now holds one comparison, `sameAnswer`, with `showAnswer` for
messages: text that parses as JSON compares as the value it holds (lists and
objects element by element, every scalar as its text, so 3 and "3" agree), a flat
list with unquoted items reads as a list, and a bare comma-joined list matches the
same list in brackets. A different element, order, length, grouping or true/false
still fails. The examples gate and the C# comparison use it, and the mutation
check inherits it because it runs the same gates. The write prompt tells the model
to write list answers with `formatList` and to compare in `checkReference` with
`sameAnswer`, since the differential gate's complaint comes from that
model-written function.

The retry loop also stops when two tries in a row fail the same gate with the same
complaint text. The model changed its files and nothing moved, so the cause is
probably the pipeline or its checks; the failure says so instead of spending the
last try. A failure that changes between tries still gets the full three.

## 2026-12-02 - the contract gate names the unfilled placeholder

"Step 1 has an unfilled placeholder" gave the model nothing to fix. The complaint
now names each `{name}` once, with the note key (the `// @step` marker) and steps it
appears in, and says whether the name is missing from WATCH (listing what WATCH
does declare) or is in WATCH but had no value at those steps. The write prompt
states the placeholder rule outright, and the feedback to the model keeps up to
900 characters per failed gate.

## 2026-12-02 - every check names the exact thing, and the prompt states every rule

A failed paid run should not be the way a rule is learned. Each way a model-written
folder can fail now has a complaint that names what to change, and a test in
`scripts/generate/complaints.test.ts` that plants the fault and asserts the
message. A new first check, `scripts/generate/shape.ts`, runs in the isolated child
before the gates and names a missing `demo` export, a wrong id, field names or
approach ids, a `// @step` key with no NOTES entry, a malformed marker line, and an
entry function SOURCE does not declare. The write prompt's rules now come from one
function, `writeRules`, and a test fails if a rule the checks enforce is not in it.

## 2026-12-02 - a load failure names the file, line and source line

The isolated child maps the throw back through source maps and reports the first frame
inside the model's folder with that line of code. A "not a function" or "undefined" throw also
says a typed field arrives as a plain string. The write prompt now says list fields are
parsed in input.ts into a real array and that files only export, with no work at import time.

## 2026-12-02 - one model call per file, a lint gate, and why the reply was empty

Live runs showed the "length" and "no text" failures were the same thing: the model
(claude-haiku-5-5, a reasoning model) spent the whole 16000-token budget thinking and sent
no text. `reasoning_effort` and the provider thinking options had no effect. The write now
makes one call per file (input, reference, views, each approach, then index), each shown
the files already written. A retry re-asks only the files its complaint names. An empty
reply now says finish reason, tokens and the message's field names. A provider failure
removes the folder it scaffolded. The isolated child also lints the folder with the repo's
ESLint rules, and the prompt states them.

## 2026-12-02 - the generator fails the way the repo fails

A generated demo passed every generator gate and still broke `npm run typecheck`, two contract
tests, the README test and the structure test. The generator now runs: a typecheck over the
folder (file, line, message), the contract check against the shown C# listing (every beat's line
needs one `// @js:<line>` mirror), the repo's lint, and on registration it also maps the folder
in `structure.test.ts` and regenerates the README list.

## 2026-12-03 - deleting a problem is a button on the generate screen

Regenerating a problem used to mean a terminal command. The generate screen now looks the
number and title up against the registry (`POST /registered`) and, when the problem is already
there, shows a card naming its folder, id and pattern and listing everything a delete removes.
Propose is disabled while a registered problem sits in the form. `POST /remove` refuses without
`confirmRemove: true` and does the whole inverse of registration in one step: the folder and its
goldens, the `index.ts` import and entry, the id in `patterns.ts`, the folder entry in
`structure.test.ts`, and the README list. `scripts/generate/unregister.ts` owns that, and the
same Prettier pass registration runs keeps the registry files formatted. The one hand-written
model folder (`numberOf1Bits191`) is refused. A delete that empties a pattern leaves that
pattern with no problems, so the repo test that every pattern has one fails until the problem
is generated again; the card says so before it removes anything. A test registers a folder,
deletes it, generates it again and runs the full suite.

## 2026-12-03 - the removal is atomic, and every edit is checked before the folder goes

Deleting 155 through the screen removed its folder and left `structure.test.ts` still
importing it, because that file names the import `demo155` and the map entry
`minStack155: demo155,` while the removal only knew the shape where the alias is the folder
name. The edit matched nothing, nothing said so, and the folder was deleted anyway.

`unregisterProblem` now finds an import by its source rather than by its alias, requires the
registry line to be there before it edits it, and checks every file after the edit: if any of
them still names the folder, or a shape is not one it reads, it throws before a single write.
Writes are put back if formatting or the README fails, and the folder and its goldens are
deleted last, so a removal either completes or changes nothing. The route returns the message
and the screen shows "Delete failed." with it. `src/demos/registry.test.ts` reads the registry
as text and fails with the folder's name if an import and a folder ever disagree, so today's
state is named rather than reported as a module error.

## 2026-12-03 - a removal survives the reload it causes, and the draft survives with it

Deleting from the screen rewrote `src/demos/patterns.ts`, which the Vite plugin imported for the
pattern list. That made the file a Vite config dependency, so the edit restarted the dev server
mid-request, the page reloaded, the form emptied, and the outcome never arrived. The plugin now
reads the pattern names from the file as text (`patternNames`) and imports nothing the generator
writes, so a delete no longer restarts the server.

The page still reloads when modules under `src/demos` change, and that is fine now: `POST /remove`
starts a removal under an id the browser makes, and `GET /removal/<id>` reports it, so the work
finishes even when the response is lost. The screen keeps the draft and the pending removal in
sessionStorage, restores the number, title and statement on mount, and collects the outcome after
the reload: the note names what went, the card disappears and Propose is free again without
retyping. A failed removal says "Delete failed." with the reason, and a removal that never reaches
the server gives up after a minute and says so.
