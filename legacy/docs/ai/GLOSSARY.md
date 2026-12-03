# GLOSSARY

**Plan** - the thing the renderer consumes: id, title, input, result, code,
views, steps. Built by a demo file today, by a model later.

**Trace** - what the recorder measured: code, meta, steps. A plan wraps a trace
and adds presentation.

**Step** - one recorded moment: `{ i, line, marker, note, vars }`. Steps are what
the player moves through.

**Marker** - a short machine name for what happened at a step (`push-count`,
`letter`). Shown as a chip; used by tests and, later, by the plan generator.

**Note** - the sentence under the drawing. Always a template with `{name}`
placeholders, filled by the recorder from measured values. A plan never contains
a literal state value.

**View** - a component that draws one measured variable: array, stack or scalar.
Declared in a plan's `views` list.

**View kind** - the `kind` discriminator on a view spec. Adding a kind means a
component, a case in `ViewSpecRenderer`, and a line in the docs.

**Source** - the name of the measured variable a view reads (`curNum`,
`countStack`). Every view's source must exist in every step.

**Recorder** - `Recorder` in `src/lib/trace.ts`. Tags values, keeps ids, builds
steps.

**Tagged value** - the JSON-safe form of a runtime value: `{ t: "num", v: 12 }`,
`{ t: "arr", id: "o3", items: [...] }`. No classes, no cycles.

**Heap id** - the id the recorder assigns to an object through a `WeakMap`
(`o1`, `o2`, ...). It is stable for the life of that object, which is what lets
a view animate instead of remount.

**Slot vs value identity** - a stack slot is identified by its position
(`<collection id>:<index>`); a value is identified by its heap id. For a stack,
slot identity is enough because elements only change at the top. A shuffled list
needs objects so values keep their own ids.

**Instant / snap** - rendering a step with `duration: 0`. Used when the user
jumps more than one step: the state must land, not animate through history.

**Pulse** - the fading ring on an element that changed in this step.

**Stagger** - the 80ms per-change delay so several changes in one step animate in
order instead of at once.

**Trust boundary** - presentation decides what to watch; code decides what is
true. The renderer cannot invent a value because it never receives one from the
plan.
