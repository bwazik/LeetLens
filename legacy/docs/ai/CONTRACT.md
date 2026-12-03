# CONTRACT

The data the renderer consumes. This is the thing to keep stable: a plan is
replaceable, a trace is replaceable, this shape is what they agree on.

## Provenance

Every problem carries a `provenance` record (`src/lib/provenance.ts`), required by
`DemoSpec`, so a new problem cannot arrive without one:

```ts
{ id, title, statement: { url, fetched: false } | { url, fetched: true, hash, reviewedBy, reviewedAt },
  examples: "written here",
  approaches: Array<{ id, source }>,
  csharp: "mirror of the executed source, checked by hand",
  verified: "2026-12-02" }
```

The statement is a link, and a hash only once a person has fetched and read it;
the examples in the fields are our own inputs. `src/demos/provenance.test.ts`
holds every problem in the registry to that, and refuses any field long enough to
hold somebody else's paragraph.

## Problem and approach

A problem is a folder under `src/demos/`. It owns its typed input and one or more
approaches; an approach is a whole run, not a label.

```ts
interface DemoSpec {
  id: string; // "two-sum-167"
  label: string; // chip text
  fields: DemoField[]; // the typed input
  approaches: ApproachSpec[]; // at least one
  defaultApproach: string; // the one the problem opens on
  examples: DemoExample[]; // worked examples the solution must reproduce
  randomValues?: (random: () => number) => Record<string, string>;
  checkReference?: (values: Record<string, string>, result: string) => string | null;
}

interface ApproachSpec {
  id: string; // "two-pointers"; also the golden file suffix and the test id
  label: string; // chip text, in the reader's words
  summary: string; // one sentence under the chips: what it does and what it costs
  build: (values: Record<string, string>) => Plan;
  setup: (values: Record<string, string>) => RunSetup; // the run, without the plan
  run: RunSpec; // what the gates execute elsewhere
}

interface RunSetup {
  args: unknown[]; // arguments to the entry function
  context?: Record<string, unknown>; // anything the source closes over
  format?: (value: unknown) => string; // how the answer is written down
}

interface RunSpec {
  source: string; // the same SOURCE string `build` runs
  entry: string; // the function the source declares
  watch: WatchEntry[]; // the names captured at every beat
  notes: Record<string, string>; // one template per marker
}
```

- `build` is called on demand, never at import: the page asks the plan worker
  for it and the worker is what calls it. A problem module that built a plan at
  module scope would run a solution before anyone opened it, which
  `src/demos/lazy.test.ts` fails on.
- `build` and `setup` take the same values and must describe the same run:
  `build` wraps `setup` and records a trace, `setup` is what a gate runs without
  a renderer.
- `examples` are the problem's own worked examples, at least one, each a set of
  field values and the answer they must produce. They are checked by the
  `examples` gate whether or not the reference agrees, because the reference and
  the solution can be wrong together.
- `randomValues` is a valid input from the same bounds the fields enforce, and
  `checkReference` is an independent answer: `null` when the result is
  acceptable, or one sentence saying what is wrong with it. The differential
  gate compares every approach's result against it, so the two are the problem's
  own statement of what "right" means, written without looking at the source.

- `approaches.length === 1` means no chip row is drawn at all, which is 102 today.
- Switching approach rebuilds at once and remounts the player: the walk restarts
  at step 1, paused, and the typed input stays.
- The line under the chips reads `<label> · <n> steps. <summary>`, where `n` is
  the step count of the run on screen, so it never describes another run.
- Each approach has its own golden trace and its own C# listing, named
  `<problem id>.<approach id>.trace.json` and `.display.txt`.

## Plan

```ts
interface Plan {
  schema: number; // PLAN_SCHEMA, the version of this shape
  id: string; // stable slug, e.g. "decode-string-394"
  title: string; // shown as the problem title
  input: string; // the input the trace was recorded with
  result: string; // what the solution returned
  quote?: boolean; // wrap input/result in quotes in the header; default true
  code: string[]; // one entry per line, 1-based when referenced
  views: ViewSpec[]; // every view the plan declares
  layout?: PlanLayout; // where each view goes; unplaced views are not drawn
  steps: Step[];
}
```

## PlanPanel

```ts
interface PlanPanel {
  id: string; // stable, for keys
  views: string[]; // view ids drawn side by side, in this order
}
```

Panels are a list, not a canvas-plus-rail pair, so a new view is a matter of
naming the panel it belongs in and where that panel sits. `layout.canvas` is the
one view drawn large at the top; `layout.panels` is the ordered list under it, at
most two today.

## PlanLayout

```ts
interface PlanLayout {
  canvas: string; // the one view drawn large at the top
  panels?: PlanPanel[]; // under the canvas, in the order they are drawn // view id: the structure the code is walking over
  rail?: string[][]; // at most two panels, each a group of view ids
}
```

- The **canvas** is drawn large at the top; pointers attach to the cells they
  index. There is no separate pointer column.
- The **rail** holds only the state that is not the canvas, in at most two
  panels, each drawing its views side by side.
- A view named nowhere is not rendered; a test enforces every view is placed.

## ViewSpec

```ts
type ViewSpec =
  | {
      kind: "array";
      id: string;
      label: string;
      source: string;
      pointers?: Array<{ name: string; indexSource: string }>;
    }
  | {
      kind: "tree";
      id: string;
      label: string;
      hint?: string;
      source: string; // values, one per node
      leftSource: string; // child index per node, -1 for none
      rightSource: string;
      statusSource: string; // unvisited | queued | visited | current | pruned
      rootSource: string; // measured root index, -1 draws an empty tree
    }
  | {
      kind: "graph";
      id: string;
      label: string;
      hint?: string;
      source: string; // one label per node
      columnSource: string; // the column each node sits in
      degreeSource?: string; // remaining in-degree per node, drawn as a badge
      statesSource: string; // unvisited | frontier | current | drained | blocked
      edgesSource: string; // live edges as "from>to" index pairs
    }
  | {
      kind: "grid";
      id: string;
      label: string;
      hint?: string;
      source: string; // every cell's value, row-major: "1" land, "0" water
      columnsSource: string; // how many columns; rows follow from the length
      statesSource: string; // water | land | flooded | current
      pairsSource?: string; // cells trading this step, as "from>to" index pairs
    }
  | {
      kind: "groups";
      id: string;
      label: string;
      hint?: string;
      source: string; // one label per node
      rootSource: string; // the root's label per node: same root, same set
      statesSource: string; // member | current | cycle
    }
  | {
      kind: "trie";
      id: string;
      label: string;
      hint?: string;
      source: string; // one character per node, empty for the root
      parentSource: string; // parent index per node, -1 for the root
      endsSource: string; // "1" when a word ends at that node
      statesSource: string; // unvisited | path | current
    }
  | {
      kind: "queue";
      id: string;
      label: string;
      source: string;
      idsSource?: string; // stable ids, so a dequeue leaves at the front
      hint?: string;
    }
  | { kind: "stack"; id: string; label: string; source: string; hint?: string }
  | {
      kind: "map";
      id: string;
      label: string;
      source: string;
      statesSource?: string; // one state per row, "hit" lights it
      shape?: "map" | "set"; // declared, never inferred; default "map"
      hint?: string;
    }
  | { kind: "scalar"; id: string; label: string; source: string };
```

- `source` names a measured variable, and it must exist in **every** step.
- A node's `ends` mark and its `states` entry are separate: a node can end a word
  and still be off the path the current walk is on, and the picture must be able to
  say both at once.
- `pointers` is a list, not a special case: one pointer for a scan, two for a
  window. Each `indexSource` names a measured number (an index). Out-of-range or
  missing means "no pointer"; two pointers may sit on the same cell.
- `id` is unique within a plan and is used for React keys and `layoutId`
  namespacing.
- `map` reads a measured `Map` (one row per key, the value as the row's detail)
  or a `Set` (one row per member). `statesSource` names a parallel array, one
  entry per row in the map's own order, and `"hit"` lights that row. `shape` is
  declared, not inferred: an empty map is still a map and keeps its two columns.
- `tonesSource` names a measured array of tone names (`digit`, `bracket`,
  `letter`, or any tone with a CSS rule such as `out`), one per item. Because it
  is a measured variable it may change per step: 167 dims the cells its window
  has moved past. The renderer turns a tone into a CSS class; the plan decides
  which item gets which tone.
- `hint` is a short type label next to a region name (`int`, `numbers`): text,
  never state.
- A `tree` view reads five measured arrays. The shape (children, root) is
  constant during a run, so node positions never move; `status` changes.
  `pruned` is a status like any other: the view fades that node, the plan decides
  which nodes the walk has ruled out. The `\u2039`/`\u203a` ordering marks on each
  node are drawn by the renderer and are not measured values.
- A `graph` view reads four measured arrays plus the edges. The columns and the
  node list are constant during a run, so a node never moves; `degree` and
  `states` change. `edgesSource` holds only the edges still in play, so a
  used-up edge is an absent one and the view animates it out. An edge whose
  source node is `current` is drawn in accent: the arrows about to be used.
- A `queue` view is an array plus optional stable ids: without `idsSource` a
  dequeue looks like the last item leaving, with it the front leaves.
- A `grid` view reads three measured arrays. `columnsSource` is a single number,
  so the rows follow from the length of `source`; `statesSource` is one entry per
  cell. Land and water come from the value, not from the state: the view draws a
  cell by its own digit, and the state only says whether a walk has touched it.

## Source and beats

```ts
runProgram({ title, input, source, entry, args, watch, notes, context, format }): { trace, display }
```

- `source` is one string: the code that runs and the code on screen. A line
  matching `// @step <name>` is a beat. It becomes a capture call at that spot
  and is removed from the display, so `plan.code` is `source` minus its marker
  lines, nothing else rewritten.
- A marker may say when it happens: `// @step <name> if <expression>` compiles
  to `if (<expression>) __hit(...)`, so a beat inside a branch fires only when
  the branch was taken. The line is still the statement above the marker.
- A beat's `line` is read off the text: the nearest line above the marker that
  is a statement at the marker's own indentation or shallower. No demo passes a
  line number.
- `watch` lists what is captured at every beat: a name, or `{ name, expr }` for
  a value computed from the scope - the drawing-only arrays a demo would
  otherwise mutate by hand. The expression is compiled as a function of the beat,
  so it can ask which one it is (`beat === "pop" ? node : null`). A name that is
  not in scope records `{t:"undef"}` and never throws.
- `context` carries values a watch expression may read besides the algorithm's
  own scope: the flattened tree 102 draws, the node index behind it. Each key
  becomes a `const` at the top of the compiled body, so an algorithm must not
  use that name itself.
- A derived array keeps its identity across beats: the next beat writes its
  items into the same array, so the view animates instead of remounting. An
  expression that hands back the same array every beat (a context array) is left
  as it is rather than emptied and refilled.
- `format` renders the returned value for the header (`[[3], [9, 20]]` instead
  of `3,9,20`); the default is `String`.
- `notes[name]` is that beat's template. A marker name may repeat (167's two
  `compare` beats); an `else` marker takes the `if` that chose it.
- `TRACE_SCHEMA` (`src/lib/trace/`) versions the stored trace shape: change
  `Step`, bump it, regenerate the golden trace in the same commit.

## Step

```ts
interface Step {
  i: number; // 0-based position
  line: number; // 1-based line in plan.code, the displayed source
  marker: string; // short name, e.g. "push-count"
  note: string; // already filled from measured state
  vars: Record<string, TaggedValue>;
}
```

## TaggedValue

Plain JSON, no classes, no cycles:

```ts
{ t: "num"; v: number } | { t: "str"; v: string } | { t: "bool"; v: boolean }
| { t: "null" } | { t: "undef" } | { t: "nan" } | { t: "inf"; v: 1 | -1 }
| { t: "arr"; id: string; items: TaggedValue[] }
| { t: "set"; id: string; items: TaggedValue[] }
| { t: "map"; id: string; entries: [TaggedValue, TaggedValue][] }
| { t: "obj"; id: string; entries: [string, TaggedValue][] }
```

- `id` is the slot the value was recorded in: the variable's name, then one
  segment per step down (`queue`, `board.2`, `seen.0`). It is decided by the
  recorder when it records the value, so the same slot keeps its id at every
  step, an array rebuilt each beat needs no help keeping one, and the same source
  and input always produce the same ids.
- Cycles become `{t:"str", v:"[cycle]"}`; depth past 6 becomes `[deep]`.
- A whole plan must survive `JSON.parse(JSON.stringify(plan))`; a test checks it.

## The shown listing, and a copy of it

```ts
display?: { language: string; code: string[]; declaration?: string };
```

- `display.code` is what the panel shows when it differs from `code` (394, 167
  and 102 all show C# over a JavaScript run); `code` stays the executed source.
- `display.declaration` is the line the demo file opens its own array literal
  with, `const CSHARP = [` or `export const CSHARP = [`. The panel needs it
  because the copy it hands back has to paste into that file without an edit.
- `toFilePayload(code, declaration)` writes exactly that literal: the
  declaration line, one `  "<line>",` per line, `];`, a trailing newline. Quote
  style follows Prettier's rule (double quotes unless the line holds more double
  quotes than single ones), which is why a copied listing reproduces the file
  byte for byte. `src/lib/listing.test.ts` holds each approach to that: it finds
  the one file in the repo whose literal parses to the same lines and compares
  the payload to its text.

## Two versions, and where they are checked

`PLAN_SCHEMA` (`src/lib/schema.ts`) versions the plan a renderer draws;
`TRACE_SCHEMA` versions a stored trace. Both shapes are also zod schemas
(`PlanSchema`, `TraceSchema`), written by hand against the types in this file and
in `trace/values.ts`, and a test builds a real plan and a real trace through
both so the two cannot drift.

They are checked where a value crosses a line:

- **Plan, on arrival from the worker.** `src/shell/plan-source.ts` runs
  `parsePlan` on the reply, so a malformed plan is a sentence on the input bar,
  not a broken drawing. The in-place fallback is checked the same way.
- **Plan request, on arrival in the worker.** `src/shell/plan-worker.ts` runs
  `PlanRequestSchema` on what it is posted: an id, an approach id, and string
  field values.
- **Stored trace, before it is compared.** `src/demos/golden.test.ts` runs
  `parseTrace` on the fixture, so an old or corrupted golden fails loudly.

A failure reads like `the plan does not match version 1 at views.0: expected
string, received undefined`, naming the field rather than saying "invalid".

## Identity, and the node protocol

Two small things a view can lean on, added before the sixth view so it does not
have to invent them:

```ts
type ViewIdentity = "slot" | "value"; // per view, default "slot"
interface ViewNode {
  id: string;
  label: string;
  detail?: string; // what to say under the label
  state?: string; // a name the view may colour by
}
```

- `identity: "slot"` gives a cell the id of its position (`queue:0`), which is
  right for a stack or a window walked by index. `identity: "value"` gives it the
  id of its own text (`queue:v:b`), which is right when the item moves: a set
  member, a map key. A view that says nothing gets the slot rule.
- `toNodes(value, state)` turns a measured Map or Set into `ViewNode[]`: the id
  comes from the key or member, the label is that key or member, and a map's
  value becomes the detail. A parallel array of strings supplies `state` per
  node, so a lookup can light one row without the node knowing anything about
  colour.

## Guarantees a plan must hold

1. Every `views[].source` is present in every step.
2. Every `step.line` is a real line of `code`.
3. Every `{placeholder}` in a note resolves to a variable of that step.
4. The same slot keeps one id across all steps, and two slots never share one.
5. `code` is the demo's `SOURCE` minus its `// @step` lines.
6. Every beat line lands on the statement its marker follows, as the TypeScript
   parser reads the source. Indentation plays no part: a marker after a closing
   brace, before an `else` or after a one-line `if` is checked against the block
   it sits in, and `scripts/gates-core.ts` recomputes it from a syntax tree as a
   second opinion.
7. A run stops at `maxSteps` beats (500 by default) and says so instead of
   running on: `the run passed the step ceiling of N beats, so it is not
drawable`.

## How this gets replaced later

The bigger schema adds per step a code location, typed view options and a
`planVersion`. The rule that survives: **no state values in the plan**.
