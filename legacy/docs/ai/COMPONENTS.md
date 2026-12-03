# COMPONENTS

All components are problem-agnostic. If a name from a specific problem appears
below `src/player/` or `src/components/`, that is a bug.

## Views (`src/components/views/`)

### ArrayView

```ts
{ viewId: string; items: ViewItem[]; pointers?: Array<{ name: string; index: number }>;
  tones?: string[]; instant?: boolean; delay?: number; pulseToken?: number }
```

A horizontal row of cells from `items: { id, value }[]`. Each pointer is its own
element carrying `layoutId={"<viewId>:pointer:<name>"}`, so when an index moves
its label travels to the new cell instead of blinking out and back in; pointers
that share a cell sit side by side in a row, so two never collide. `tones` is one
tone name per item (`digit`, `bracket`, `letter`, `out`), turned into
`cell--<tone>`; cells the window has passed get `cell--out` and fade. Cells carry
`layout` so a reorder animates. Long inputs scroll horizontally; cells never
shrink, so the pointers stay aligned.

### StackView

```ts
{ viewId: string; label: string; items: ViewItem[]; hint?: string;
  instant?: boolean; delay?: number; pulseToken?: number }
```

A stack drawn as a **well**: a fixed-width, tall container (`208px`, `min-height
212px`) with full-width bars resting on its floor (`column-reverse`), so the
height of the stack and the item on top are both readable. Every well is the
same width, so two stacks line up as a pair; on narrow screens a well fills its
panel and the pair stacks. Bars enter with a spring from below and leave upward
through `AnimatePresence`, the rest shift with `layout`. The top bar carries
`stack__item--top` and a travelling ring (`layoutId={"<viewId>:top"}`). An empty
well keeps its size and shows a centred muted `empty`.

### TreeView

```ts
{ viewId: string; label: string; hint?: string;
  nodes: Array<{ id: string; value: string | number; left: number; right: number; status: string }>;
  root: number; instant?: boolean; delay?: number }
```

A binary tree drawn as circles joined by SVG lines. Positions come from the
tree's shape: x is the node's index in an in-order walk (a parent sits between
its subtrees, so no two nodes share a column) and y is its depth. The layout is
memoised on the shape alone, so values and statuses change without a node
moving. Status classes: `unvisited` (dimmed), `queued`, `visited`, `current`
(accent), `pruned` (faded to 0.22 with a dashed border: the subtree this walk
turned away from). A tree wider than its panel scales down to 0.65 and then
scrolls.

Every node also carries the ordering rule the tree keeps, so a walk can be read
without knowing it: a faint `\u2039` on the left edge and a faint `\u203a` on the
right, meaning smaller on the left and bigger on the right. They are drawn by the
renderer, not the plan, and sit at 0.55 opacity so they never compete with a
node's status.

### GraphView

```ts
{ viewId: string; label: string; hint?: string;
  nodes: Array<{ id: string; label: string; column: number; degree: number; status: string }>;
  edges: Array<{ from: string; to: string }>; instant?: boolean; delay?: number }
```

A directed graph in columns: x is the node's column and y its place in that
column, with short columns centred against the tallest, so the layout is
memoised on the columns alone and a node never moves as steps play. Arrows are
cubic curves with an arrowhead; two nodes in the same column bend out to
whichever side keeps the pair from crossing (down the right, up the left), so a
cycle between neighbours reads as a loop, and a backwards arrow goes over the
top. Only live edges are passed in, so a used-up edge animates out through
`AnimatePresence`. Status classes: `unvisited` (dimmed), `frontier` (a ring, the
queue), `current` (accent), `drained`, `blocked` (the leftover cycle). Every node
carries a badge with its remaining in-degree - the number the algorithm reads -
and the arrows leaving a `current` node are drawn in accent.

### GridView

```ts
{ viewId: string; label: string; hint?: string; columns: number;
  cells: Array<{ value: string; status: string }>;
  pairs?: Array<[number, number]>; instant?: boolean; delay?: number }
```

A grid drawn as rows and columns, with a faint ruler along the top and the left so
a cell named as `r,c` in a note can be found on the picture. Land and water are
not two tints of the same square: land is a filled, bordered cell with its digit at
full contrast and a heavier weight, water is an empty dashed square with a faded
digit, so the two read apart at a glance and a flood covering an island is a shape
the eye can follow. Status classes: `water`, `land`, `flooded` (letter tone) and
`current` (accent).

`pairs` is the second kind of grid problem: cells trading values this step, as
`[from, to]` cell indices. Each pair is one thin accent arc, drawn over the cells
in the grid's own coordinates (no measuring in the browser), bowing away from the
middle of the cells that are trading, with the arrowhead at the cell the value
lands in. Four pairs make a ring read as a cycle rather than as four values
repainting at once. No pairs, no arcs.

### GroupsView

```ts
{ viewId: string; label: string; hint?: string;
  groups: Array<{ id: string; label: string; members: Array<{ label: string; state: string }> }>;
  instant?: boolean; delay?: number }
```

Sets drawn as boxes with their members as chips, one box per root. This is the
answer a union-find exists to give - two nodes are connected when their chips are
in the same box - so the box is the picture and the parent array is the panel. A
merge is two boxes becoming one; a chip in `cycle` means an edge landed on two
chips already in one box, and the box itself is marked in the danger tone.

### TrieView

```ts
{ viewId: string; label: string; hint?: string;
  nodes: Array<{ id: string; ch: string; parent: number; ends: boolean; status: string }>;
  instant?: boolean; delay?: number }
```

The characters sit on the nodes, so a word reads down the picture without a
caption. Placement comes from the shape: a leaf takes the next free column and a
parent sits at the middle of its children, so a chain of single children stays in
one column and only a real branch opens the picture out. Status classes:
`trie-node--unvisited`, `trie-node--path` (letter tone) and `trie-node--current`
(accent). `ends` adds `trie-node--ends`, a small ring under the character, and the
ring is a mark rather than a state: a node can end a word and be off the current
path, and it then keeps its ring in the muted colour.

### QueueView

```ts
{ viewId: string; label: string; hint?: string; items: ViewItem[];
  instant?: boolean; delay?: number }
```

A horizontal well: `front` on the left, `back` on the right, the front item in
accent. Items slide in at the back and leave from the front with the spring, and
the rest shift along via `layout`. An empty queue keeps its size and shows a
muted `empty`.

### MapView

```ts
{ viewId: string; label: string; hint?: string; nodes: ViewNode[];
  shape?: "map" | "set"; instant?: boolean; delay?: number }
```

A map or a set drawn as a table of rows: the key on the left, an arrow, the
value on the right, and a header naming both columns. Rows are keyed by the
node's own id and use `layout`, so a row keeps its identity when rows above it
come or go; a new row enters from the left, so the table reads as growing.

It teaches two moves and nothing else: an insert makes a row appear, and a lookup
lights the row it found (`map__row--hit`: accent ring, accent key and value) for
as long as the node's state says `hit`. An empty map keeps its box and its two
columns and shows a muted `empty`, because a map that is still a map must not
change shape when it empties.

`shape` is **declared by the plan**, not inferred from the nodes: `"set"` draws
the same table with one centred column and the header `member`, so the shape is
learned once and the difference stays visible.

### ScalarCard

```ts
{ label: string; value: string; instant?: boolean; delay?: number; pulseToken?: number }
```

A labelled mono card. On change it pulses (scale keyframes) and shows a fading
ring. Empty strings render as `""` so a blank card is never ambiguous.

### Pulse

```ts
{
  token: number;
  transition: Transition;
}
```

A ring that replays when `token` changes. `token` is the step index + 1, so the
same element can pulse once per step.

### InputBar (`src/components/`)

```ts
{ fields: DemoField[]; values: Record<string, string>;
  onChange: (name: string, value: string) => void; onReset: () => void;
  error: string | null; pending: boolean }
```

The editable input for the current demo. The fields come from the demo spec, so
394 gets one string field and 167 gets numbers plus a target. It shows either
the build error, `re-tracing...`, or a one-line explanation. It owns no state.

## Dispatch

`ViewSpecRenderer({ view, step, instant, delay, pulseToken })` switches on
`view.kind`. Add a kind here and in `plan.ts`.

## Player (`src/player/`)

### Player

`{ plan: Plan }`. Owns the step index and everything derived from it: the active
line, the changed-variable list, stagger delays, snap-on-jump, auto-play, the
keyboard shortcuts (arrows, space, home, end, r). Renders header, canvas, rail,
note, controls, code panel. The layout comes from `plan.layout`: the canvas view
at the top, then at most two rail panels; a view the plan does not place is not
drawn. An empty step list renders `EmptyState`.

### ListingPanel (`src/components/ListingPanel.tsx`)

`{ plan, step, draft?, onDraft? }`. The shown listing, its toggle, and the edit.
It renders the bar (toggle, scratch marker, edit/copy/reset) and the lines; the
diff is `diffMask(committed, draft)` from `src/lib/listing.ts`, and the copy is
`toFilePayload` of the same. `draft`/`onDraft` come from the shell so an edit
survives a rebuild; without them it keeps the edit locally. It writes nothing,
saves nothing and calls nothing but the clipboard.

### Controls

`{ index, total, playing, speed, onJump, onTogglePlay, onSpeed, onReset }`.
Scrubber, previous, next, auto-play, reset, speed select, step counter, keyboard
legend. It owns no state.

## States and failure (`src/components/`)

| Component             | When                                                   |
| --------------------- | ------------------------------------------------------ |
| `states/LoadingState` | Suspense fallback while the demo chunk loads           |
| `states/EmptyState`   | a plan with no steps, or no views                      |
| `states/ErrorState`   | a plan that throws while rendering                     |
| `ErrorBoundary`       | class boundary around the player, with a reload button |

## Adding a view kind

1. Add the variant to `ViewSpec` in `src/lib/plan.ts`.
2. Add the component under `src/components/views/` with the same prop shape
   (`instant`, `delay`, `pulseToken`).
3. Add a case in `ViewSpecRenderer`.
4. Document it here and in `CONTRACT.md`; add a test that renders it.
