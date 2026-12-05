# M4 decisions: the spec path, derived notes and presentation

For a contributor (human or model) who needs to know why the spec path is built this way. Start with [ARCHITECTURE.md](ARCHITECTURE.md) for how it fits together and [TESTING.md](TESTING.md) for the guard. Code lives in `src/lib/spec/` (schema, analyze, kinds, adapters, events, notes, layout, tones, compile) and `scripts/spec/` (convert, conformance, context-audit). Read this before changing how a note or a view is produced.

## 1. The note model

A beat's note is assembled by code from three parts, in this order (`notes.ts`):

1. **what**: derived from events. `events.ts` diffs two snapshots and `notes.ts` writes one sentence per change ("pop 2 off index stack, best 6 → 10"). Every number is read off the run.
2. **detail** (optional, per marker): a template over tracked values, such as `{height} tall and {width} wide: {height} × {width} = {area}`. Every `{name}` must be a watch entry (analysis checks it). Numbers are filled from the run's snapshot. If a value is missing at a beat, the beat gets no detail. It never gets a guess. Digits outside a placeholder are refused.
3. **why** (optional, per marker): static model-written text, at most 140 characters, explaining the meaning of the beat.

**Why `why` refuses digits and braces.** The same spec runs on every input, including the user's own. A number typed into prose ("the 5 is popped") is true for one input and false for the next. So `why` carries meaning only, and code refuses digits and braces (`schema.ts`). Braces are refused so a `why` cannot smuggle in a placeholder.

**Why `detail` may carry numbers.** It does not carry them: it carries placeholders, and the numbers are read from the run, so they cannot go stale. The schema still refuses a digit typed outside a placeholder, for the same reason as `why`.

## 2. Why the first derived note was dry, and what changed

The first version only listed events, and it read as a log. The fix was not to make it shorter. **A note is judged by redundancy, not length.** Rule: _a clause must say something the picture does not already show._

- Dropped: pointer moves (the pointer is drawn on its cell), a structure's contents right after a push (the structure is drawn), and a repeat of a state change already named.
- Kept: a scalar's before and after, a cell write, what went in or out of a structure, and the `why`.
- A beat with nothing else to say falls back to the `why`, then to the pointer moves, then to "Nothing drawn changes here."
- Notes name a view by its on-screen title, lowercased inside a sentence ("index stack"), with an acronym keeping its capitals (`inSentence()`), not by the variable name. An earlier attempt capitalised mid-sentence ("Best 0 → 8"). Do not go back to variable names, and do not capitalise mid-sentence.

## 3. Presentation rules, and why each exists

Each is spec data on a watch object. Code does not guess any of them, and the converter copies each from legacy.

- **Titles come from `label`.** The default is the name split into words. Legacy titles are copied by the converter so the converted picture reads the same.
- **`hint` is optional spec data, not derived from type.** Legacy does not show a hint everywhere: its int scalars (`maxArea`, `best`) have none, and "day numbers" on #739's stack is meaning, not a type. A type rule would add hints legacy never showed and would write "numbers" for "day numbers". A hint is refused on an array view (no slot).
- **One structure plus its scalars share a panel.** Legacy does this. Giving a stack its own panel left dead space beside it in #84 and #239. Two structures stay in separate panels. Panel width follows from what a panel holds, so equal grouping gives equal widths.
- **`emphasis` is spec data**, copied from legacy. An earlier rule that emphasised scalars automatically changed pictures legacy did not change, so it was reverted. Nothing is auto-emphasised.

## 4. `draw: false`

A watch entry with `draw: false` is recorded at every beat and drawn nowhere. It needs an `expr` (guard it with `typeof x === 'undefined'` when the name is not yet declared at the first beat). It exists because a note's `detail` sometimes needs a value that is not a variable (`heights[top]`, `i - left`) and that legacy does not draw. Drawing it would change the picture, and legacy's picture is the reference. It cannot carry label, hint, emphasis, as, overlays or tones, and its name cannot clash with a drawn view.

## 5. What was deliberately not done

Do not redo these without a new decision from the owner.

- **Detail templates exist on #84 and #11 only.** Not on #239, #739 or #394. Left out on purpose, by the owner's decision. The mechanism covers them at small cost, so adding one is a conversion edit plus a conformance assertion like the existing two.
- **No mass conversion of legacy.** Legacy plans stay frozen. A legacy problem is converted only when it is touched, and bulk conversion is a gated M8 item.
- **Three approaches do not convert**, each with a reason in `NOT_CONVERTED` (`scripts/spec/convert.ts`): #394 `count-build` (the strict check that a state change needs a beat is kept), #739 `brute-force-scan` (its pointers are expressions, not variables), #84 `expand-around-each-bar` (its `area` is blank except at one beat). A reported "does not convert" is the correct outcome when a view cannot be said honestly. Do not work around it.
- **No auto-derivation** of hints, emphasis or ids. Derived view ids come from the variable name through a converter-owned map, never model-settable.
- **Whys for the five converted approaches are authored data** in the `CONVERSIONS` table. They are not generated.

## 6. The guard: conformance

The 42 legacy plans are the reference. `scripts/spec/conformance.ts` compares a converted approach with its legacy plan, and its tests run in CI (`test:ci`) on the first example input and every example:

- For every step and every legacy view, the resolved values equal the derived ones (pointers as the cell they point at, tone rows, and so on). A legacy view with no derived view is a failure, not a skip.
- Titles, hints, emphasis, legend, quote, panel grouping and canvas equal legacy's.
- Note text is NOT compared word for word (derived notes differ on purpose). What is compared is the numbers a note must state: #84's pop and flush height, width and area, and #11's area, against legacy's own note on every input.

**Rule for a contributor: every converted view and every number a note states must equal legacy's on every input. If conformance fails, fix the spec or report that the approach does not convert. Never loosen the check, edit a golden or change a legacy file to make it pass.**

## 7. Known gaps in the draft checks (M6)

The checks on a model's draft are in `scripts/generate/static.ts` (A2 to A4, no model code runs) and, later, the run checks (B-tier). Two places where the plan's wording of A2 is not what the code enforces:

- **A kept-but-undrawn collection is a warning, not a failure.** The plan's A2 says "every collection the code keeps is watched or explicitly ignored". The schema has no way to say "ignored", so `checkStatic` reports such a collection in `warnings` and does not fail the draft. Do not read the A2 list and assume this rule is enforced. Decision (owner, 5 Dec 2026): leave it a warning. If the pilot produces a spec that keeps a collection it does not watch, add an `ignore` field to the schema then, with a test, and make it a failure.
- **"`as` and overlays fit" and "the layout fits LIMITS" land as B1 failures, not A2.** Both need the values a run recorded: an `as` or an overlay is judged against the kind of value the variable actually held, and the layout against how many views and cells the real input draws. That is `resolve`, `adapt` and `layout` in the compile, which run the code. Running them in the A-tier would mean running model code there, and the plan keeps the A-tier free of it. So a bad `as` or an overlay on the wrong kind is reported by the first run (B1), with the compile stage as its rule id.
