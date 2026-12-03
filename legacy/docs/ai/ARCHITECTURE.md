# ARCHITECTURE

## The trust boundary

**Presentation decides what to watch. Code decides what is true.**

- A plan chooses: which variables are shown, which view draws each one, the
  note template for each step.
- The recorder measures: it tags the actual runtime values at each step.
- A note like `curStr becomes "{curStr}"` is filled by `fillNote` from the
  measured value. A plan cannot write a value into a note, because the value is
  not in the plan; the placeholder is.

This is why a plan can be produced by a model later without the model being
able to lie about state: the worst it can do is point a view at a boring
variable.

## The path

```
src/demos/<problem>/<approach>.ts   one SOURCE string + WATCH + NOTES + view list
        |
        | { problemId, approachId, values }  ->  src/shell/plan-worker.ts
        |   the worker owns the registry, so the page posts an id, never code
        |
        | runProgram({ source, entry, args, watch, notes })
        |   each "// @step <name>" line -> __hit(name, capture) at that spot
        v
Trace { code, meta, steps[] }          (src/lib/trace/)
        |
        | toPlan(trace, { id, views, display })
        |   the plan crosses back as JSON: parsePlan checks it there
        v
Plan  { id, title, input, result, code, views[], steps[] }   (src/lib/plan.ts)
        |
        | <Player plan={plan} />
        v
Player -> ViewSpecRenderer -> ArrayView / StackView / ScalarCard
```

1. **Record.** `runProgram` compiles the demo's source into a function: a marker
   line becomes a capture call at that spot, every other line is copied
   untouched, and the marker lines are dropped from the displayed text. The
   function runs once, when a plan is asked for, inside the plan worker. At each beat it derives the line from the
   text, reads the watched variables (a name that is not in scope records
   `{t:"undef"}`), and tags them: primitives become `{t:"num"|"str"|...}`,
   containers `{t:"arr"|"map"|"set"|"obj", id, ...}` whose id is the slot they were
   recorded in (`queue`, `board.2`), so the same slot keeps its id on every step
   and the same run always produces the same ids.
2. **Plan.** `toPlan` adds the presentation: an id and an ordered list of views.
   Each view names a variable that the steps measured. `display` is the C# panel
   when there is one; its lines carry `// @js:<n>` pointing at displayed lines.
3. **Render.** `Player` holds the step index. It diffs the current step against
   the previous one (`changedSources`), and for each view in plan order passes a
   stagger delay, a pulse token, and whether this render must not animate.
4. **Draw.** `ViewSpecRenderer` maps a view kind to a component. It knows view
   kinds, never problem names. `Player` walks `layout.panels` in the order the
   plan declares, so where a panel sits is the plan's decision, not the
   renderer's.

## One artifact, not two

The code on screen and the code that ran are the same string. That is the whole
point of the marker design: a demo cannot show one line and run another, and a
line number cannot drift, because the number is read off the text it belongs to.
The C# panel is the one deliberate mirror: it is display-only, it is not
executed, and each of its lines names the executed line it stands for.

## Why the player owns the step index

Everything else is derived: which line is active, which values to draw, which
elements changed, how much to stagger them, whether a jump should animate. One
source of state means a scrub, a button and a key press cannot disagree.

## Failure containment

- `ErrorBoundary` wraps the player: a bad plan shows a designed error panel
  instead of a blank page.
- An empty step list renders the empty state, not a crash.
- The demo is code-split (`lazy`), so the loading state is a real one.
- The plan is built in a worker with a 4 s wall clock. A source that loops costs
  a stopped worker and one sentence on the input bar, not a frozen tab; the last
  good drawing stays on screen.

## Deliberate non-decisions

- No state manager, no router, no CSS-in-JS: the app is one screen.
- The worker boundary is the contract: the page posts `{problemId, approachId,
values}` and receives a finished plan, so the viewer receives trace data and
  never code. Nothing on the page runs a solution on the main thread.
- No streaming and no cancellation beyond "the newest request wins": one plan is
  one round trip, and a stale answer is dropped by a ticket, not aborted.
