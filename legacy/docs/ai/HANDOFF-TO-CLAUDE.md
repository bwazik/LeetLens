# LeetCode visualizer: the starter, and what I want from you

I built this on 2 Dec 2026. It plays a LeetCode solution back step by step, and every number on screen comes from an instrumented run of the solution, never from narration. I want a critique of the architecture and the contracts, and I want your help with the next piece: a model that turns a problem number into these files. Section 4 is the part I care about most.

## 1. What exists today

Three problems and five approaches. 394 Decode String has `stack` (11 beats) and `count-build` (10); 167 Two Sum II has `two-pointers` (11) and `brute-force` (16); 102 Level Order has one approach (12). A problem folder holds its own input parsing, one file per approach, its view list and its C# listing, and nothing outside the folder knows its name.

The contract is one data structure. A **problem file** runs its solution through a **recorder** and gets a **trace**: one `Step` per beat, `{ i, line, marker, note, vars }`, where `line` is the line that ran, `vars` is a JSON-safe tagged snapshot of every watched variable, and `note` is a sentence whose `{placeholders}` were filled from that same snapshot, so a note cannot disagree with the numbers beside it. `toPlan(trace, opts)` adds views and layout, and the renderer draws whatever the plan says, dispatching on view kind only.

Three kinds of honesty are pinned by tests rather than promised. Each approach's trace is compared against a stored golden JSON (`TRACE_SCHEMA` versions the shape). Each approach's C# listing is compared line for line against a stored copy, and a second test asserts every step's line is mirrored by a shown line, so the listing cannot drift from the run it claims to describe. And every step is walked forward and back in a real browser, with any console error or warning failing the run.

The C# is display-only: the JavaScript runs, the C# is what I read, and each C# line ends with `// @js:<n>` naming the JavaScript line it mirrors. The listing panel can be typed over in place, and that edit is scratch: it says so permanently while any line differs, it copies out as the file's own array literal, and a reload loses it. Nothing runs it and nothing saves it.

## 2. How it got here, including what I got wrong

**Stage 0, the skeleton.** Vite 8, React 19, TypeScript, Tailwind 4, Motion 14, exact pins, committed lockfile, eslint and prettier. TypeScript is pinned at 5.9.3 rather than 7.0.2 because typescript-eslint 8.74.0 declares `<6.1.0`; the reason and the verification date are in `CONVENTIONS.md` and `DECISIONS.md`.

**The trace helper, and my first mistake.** My first version had each demo pass a line number and hand-build its own drawing variables per step: `step(7, "pop", { stack: myCopyOfTheStack })`. That is narration with extra steps. Two copies of the state can disagree, and the moment the demo changes shape the drawing is wrong while every test still passes. I threw it out. The rule that replaced it: **the displayed source is the executed source**. One `SOURCE` string per approach runs and is shown; `// @step <name>` comments become capture calls and are stripped before display, so `plan.code` is exactly what ran minus those lines. A beat's line is read off the text (the nearest statement above the marker at the marker's indentation or shallower), never passed by hand. `WATCH` captures the real variables at every beat, including drawing-only values computed by expression, so 102's flattened tree is measured, not mutated.

**Views, then the player.** Five view kinds: array with pointers, stack, scalar, tree, queue. Each is driven by props only, and a plan places one canvas plus at most two rail panels; a view the plan does not place is not drawn. Adding 167 changed the array view from one pointer to a list and added `Plan.quote`. Adding 102 added two view kinds. Neither added a branch, a name or a special case under `src/components` or `src/player`, which is the test I care about for the renderer.

**The marker scheme.** The measured engine is JavaScript because that is what I can run and trace with no toolchain. The displayed source is C# because that is what I read. `// @js:<n>` on each C# line names the JavaScript line it mirrors; `stripMarker` removes it before display, and the panel highlights the C# line whose `n` equals the step's line. One JavaScript line can own two C# lines (102's `@js:4`) and both highlight. This is a mirror, not a proof of equivalence, and I know it.

**Goldens, and why I added them after a scare.** The panel is display-only, so nothing noticed an edit to it: I could have changed a character of C# and every test would still pass. `display.test.ts` now compares each listing against a stored copy and fails with the problem and the line number. Golden traces came with the same stage, versioned by `TRACE_SCHEMA`, regenerated on purpose with `UPDATE_GOLDEN=1` after reading the diff.

**Approaches before the C#.** Two solutions to the same problem on the same input is the thing a reader actually wants to compare, and it was also the change that forced the file layout: with two solutions per problem, a flat `src/demos/` could not hold them without name prefixes, so one folder per problem came with it rather than after it. 102 stays single-approach and draws no chip row at all, rather than a row of one.

**The restructure, and what it fixed.** `src/lib/trace.ts` became `src/lib/trace/`, `src/index.css` became `src/styles/`, `DemoPlayer` became `VisualizerShell`, and each problem became a folder. The point was not tidiness: it made "a problem imports only its own files and `../../lib`" a rule a test could check. That rule is a test and not a lint rule because `no-restricted-imports` cannot tell `../twoSum167` from `../../lib/trace`; the reason is written down in `LOG.md` and `TESTING.md` so nobody re-litigates it.

**The editor.** In place, behind a toggle, keeping the numbers and the current-step highlight. An edit is scratch, and the bar says `scratch, not saved, a reload loses it` for as long as any line differs, with the count of changed lines, in the danger tone, outside the toggle so closing the panel does not hide it. Copy writes the file's own array literal (Prettier's quote rule, so it pastes back byte for byte, verified against all five real files); reset returns the committed listing; typing a line back ends the scratch state by itself. The draft is keyed to the listing it was typed over, so a rebuild keeps it and another approach drops it instead of re-attaching it to lines it was never about. I wrote the first cut with every editable line underlined to the panel's right edge, which read as a form; the underline now follows the line, and the diff dot sits after the text.

**The C# runtime, measured and not built.** I installed .NET SDK 10.0.404 and the `wasm-tools` workload, published a minimal browser-wasm app exporting one method that runs 394, and loaded it in Chromium. Measured: 3,000,807 B raw / 1,090,013 B gzip over ten files, boot to exports ready 245 ms at normal CPU and 664 ms with the CPU throttled 4x, first call 10.6-19.5 ms and warm calls 0.6-1.0 ms, 0 bytes and 0 ms when the panel is never opened because the import is lazy. The C# returned the same answer string as the JavaScript for the same input. Reflection-based `System.Text.Json` failed at the first call under trimming (`JsonSerializerIsReflectionDisabled`), so a real build needs source-generated or hand-written JSON. The whole app today is 139 kB gzip, so the runtime is 7.8x the app. My recommendation, in `docs/ai/FEASIBILITY-csharp-in-browser.md`, is not to build it yet; the decision is mine to make with those numbers, and the flip condition is that I want the C# itself to run, not just to read.

**Mistakes, named.** Hand-passed line numbers and hand-mutated drawing variables (thrown away). A C# panel nothing guarded (goldens added). 394's buffer overflowing its rail panel because ten of fourteen cells were off-screen (the row wraps now). A stylesheet split that double-counted a brace and broke the build (brace-depth count with comments stripped). And "no pixel movement" claimed before I had a harness to prove it, which is why every structural stage now ends with an old-build-against-new-build screenshot hash of the player section, per step.

## 3. The structure, for you to add to

```
src/
  demos/                      one folder per problem; nothing else knows a problem name
    <problem>/
      input.ts                fields, parse, validate, caps (the only place limits live)
      <approach>.ts           one per approach: SOURCE, WATCH, NOTES, build(values) -> Plan
      source.ts               the SOURCE string, when it is long enough to want its own file
      display.ts              the C# listing, when it is long enough to want its own file
      views.ts                VIEWS, LEGEND, LAYOUT for this problem
      index.ts                the DemoSpec: id, label, fields, approaches, defaultApproach
    index.ts                  PROBLEMS, the registry
    __golden__/               <problem>.<approach>.trace.json and .display.txt
    contract.test.tsx         the cross-problem contract, looping over every approach
    display.test.ts           every listing against its stored copy
    golden.test.ts            every trace against its stored golden
    structure.test.ts         folder isolation, no problem name outside its folder, registry complete
    typed-input.test.ts       what each problem accepts and refuses, message by message
  lib/
    trace/                    the recorder: values, run, index (no React, no problem knowledge)
    plan.ts                   Plan, ViewSpec, PlanLayout, toPlan, stripMarker, changedSources
    listing.ts                quote, toFilePayload, diffMask, lostMarkers (the listing as a file)
    demo.ts                   DemoSpec, ApproachSpec, approachOf, initialValues, showsApproachRow
    use-live-plan.ts          debounce, rebuild, error, last-good plan, selected approach
    motion.ts                 springs, stagger, reduced motion, snap-on-jump
  components/
    views/                    one drawing per view kind, props only
    ListingPanel.tsx          the code panel: toggle, scratch edit, copy, reset
    InputBar.tsx              the typed input for the current problem
    ViewSpecRenderer.tsx      view kind -> component
    states/, ErrorBoundary.tsx
  player/Player.tsx           step index, keyboard, autoplay, canvas/rail assembly
  shell/VisualizerShell.tsx   problem chips, approach row, the draft's lifetime
  shell/ApproachRow.tsx
  styles/                     tokens, layout, components, views, player, input, motion
e2e/                          smoke (every approach, every step) and editor (type, copy, reset)
docs/ai/                      ARCHITECTURE, COMPONENTS, CONTRACT, CONVENTIONS, DECISIONS,
                              GLOSSARY, LOG, PROJECT, README, ROADMAP, TESTING, UI-GUIDELINES,
                              FEASIBILITY-csharp-in-browser
```

A problem folder is five files at most: `input.ts`, one file per approach, `views.ts`, `index.ts`, and `source.ts` / `display.ts` when the code is long enough to want its own file.

Rules, and which ones a machine holds:

| Rule                                                                                                     | Held by                                                    |
| -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| A problem imports its own files and `../../lib` only                                                     | test (`structure.test.ts`)                                 |
| No problem name under `src/components`, `src/player`, `src/shell`                                        | test                                                       |
| Every folder in `src/demos` is in the registry, once                                                     | test                                                       |
| Every step's line is a real line, every note placeholder filled, every view source present in every step | test                                                       |
| One canvas, at most two rail panels, canvas first, nothing unplaced                                      | test                                                       |
| Exactly one shown line highlighted per step                                                              | test                                                       |
| Beats per approach stay in 5-16                                                                          | test                                                       |
| Each trace matches its golden; each listing matches its display golden                                   | test                                                       |
| The copied listing equals the file's own literal, byte for byte                                          | test                                                       |
| Every approach walked forward and back in a browser, no console error or warning                         | test (`e2e/smoke.spec.ts`)                                 |
| No pixel movement in a structural change                                                                 | harness: old build vs new build, per step, screenshot hash |
| Colours come from `src/styles/tokens.css`, never hardcoded                                               | convention, checked by eye and review                      |
| One accent (cyan) and three token tones (digits amber, brackets blue, letters green)                     | convention, written in `UI-GUIDELINES.md`                  |
| Dark is the default; light must work                                                                     | convention plus one screenshot per stage                   |

The last three are conventions because I have not found a cheap mechanical check for taste. Say so if you think one exists.

## 4. The lifecycle: a problem number in, these files out

This is the part I care about most. The honest summary is that the model is good at the part that is writing, and untrustworthy at the part that is measuring, and the pipeline should be built around that split.

**What goes in.** The statement text, pasted or fetched once, plus the examples with their expected answers. Not a problem number on its own: LeetCode changes, and a model reciting a problem from memory is the exact failure this project is built to avoid. If the statement is not in hand, the pipeline stops and asks for it.

**What the model receives.** The statement and examples, the `DemoSpec`/`ApproachSpec`/`Plan` types, one existing problem folder as the worked example (I would give it 167: smallest, two approaches, array view), the five-to-sixteen beat bound, the view-kind menu with what each kind means, and the style contract from section 5. Not the renderer, not the recorder, not the tests.

**What the model is allowed to write.** Only inside one new folder under `src/demos/`: `input.ts`, one file per approach, `views.ts`, `index.ts`, and one line in the registry. Nothing else in the repository. It may not write the C# listing (section 5), the recorder, the contract types, the renderer, the test thresholds, or a golden.

**The pipeline, in order.**

1. **Statement in hand**, with examples and expected answers. Missing or ambiguous: stop and ask.
2. **Model writes the JavaScript approach** as one `SOURCE` string with `// @step` markers, plus `WATCH` and `NOTES`. Its only job is that the code is the real solution and the beats are worth watching: one clear action per beat.
3. **Mechanical gates, run before a human sees anything.** The recorder runs the approach on the default input and every example. Then: the answer matches the expected answer for each example; beats land in 5-16; every note placeholder resolves; every view source exists in every step; exactly one canvas and at most two panels; every step's line is a real line; the code shown is the code that ran.
4. **The correctness gate that matters.** The expected answers come from the statement, not from the model's own run, and a second implementation (a brute force for the same problem, or the approach I already trust) must return the same answers on the same inputs. This is the gate that catches a solution which is beautiful, traces cleanly, and is wrong.
5. **Goldens are generated only after 3 and 4 pass**, in the same commit as the demo, so the diff I read is the demo plus its pinned behaviour. A golden written before the gates is a test that certifies a bug.
6. **Human review of the drawing**: every step, by eye, on the real input, asking whether the picture says what the code does. I do this because nothing in the suite knows what a picture means.
7. **C# is written by me, not generated**, and only after the JavaScript is frozen, because the markers are authored against the lines that ran. If the model needs a listing to make the panel render, it writes `// TODO(csharp)` and stops.
8. **On failure**, the model gets the failing gate's output verbatim and iterates on its own files only. A demo that cannot pass stays out of the registry; the app must never show a demo whose trace is unverified.

**Where the trust boundary sits.** At the folder. Everything the model writes is data (a source string, notes, a view list, an input parser); everything that decides whether the data is true is code the model cannot touch. That is why the model may write `SOURCE` and may not write the recorder: the recorder is what makes a claim checkable.

**What it must refuse.** Inventing an example or an expected answer; relaxing a cap or the beat bound to make a demo fit; adding a view kind because a problem does not fit the five; editing a golden, a threshold or a test to make something pass; writing or editing the C# listing; adding a problem name anywhere outside its folder; claiming a demo works without the gates having run.

**Which parts are safe to automate, and which are not.** Safe: the file scaffolding, the input parser and its caps, the view list from the kind menu, the note templates, and the mechanical gate loop. Not safe: whether the beats are the interesting ones (that is taste and it is the whole product), whether the picture explains the code, and the C# mirror. Those need me.

**What happens when the generated demo is wrong.** Two cases. Wrong answer: gate 4 fails and the demo never reaches the app. Wrong picture with a right answer: gates pass, the human review catches it, and the fix is either a different view or different beats, which is a rewrite of the approach file, not a patch to the renderer. A demo that ships and is later found wrong is the expensive case: the golden certifies it, so the fix must regenerate the golden in the same commit and the diff has to be read by a human.

**Where the C# numbers bear.** If a generated demo also had to run its C#, every problem would carry the runtime cost measured above: 1.04 MB gzip and 245 ms to 664 ms on first open, zero until the panel is opened if it is lazy. That is affordable once for the page and not once per problem, but it is 7.8x the whole app today, which is why I keep the C# as a mirror that a golden pins rather than a runtime I ship.

## 5. Forcing my own C# and a style that sticks

**My C#, not the model's.** Two mechanisms, one instruction and one gate.

The instruction, in the session's first message, phrased so it survives paraphrase:

> The C# listing in each problem is mine. Do not write, edit, reformat or "fix" any `CSHARP` array, any `display.ts`, or any `// @js:` marker. When an approach needs a listing and none exists, create the file with a single line `// TODO(csharp): <what the listing must cover>` and stop there, then tell me which lines the beats need. If a listing exists but a beat has no line to highlight, tell me which beat and which statement; do not guess a marker.

The gate: `display.test.ts` fails when a listing drifts from its stored copy, so a model that edits C# to make something compile or look right breaks a test that names the problem and the line. That is the mechanical half of the instruction.

**A style that sticks across sessions.** Sessions forget; files do not. So the style lives in the repository and the session starts by reading it:

- `docs/ai/CONVENTIONS.md` holds the coding rules: naming, file size, where a limit may live, how a note is phrased, no problem name outside its folder, one responsibility per file.
- `docs/ai/UI-GUIDELINES.md` holds the visual rules: one accent, three tones, spacing scale, when a state gets a colour and a word.
- `AGENTS.md` is the entry point and says which files to read before changing anything, and that a change to a contract means a change to `CONTRACT.md` in the same commit.

The phrasing I use to make a model follow it, in every session's first message:

> Read `AGENTS.md`, then `docs/ai/CONVENTIONS.md`, `docs/ai/CONTRACT.md` and `docs/ai/UI-GUIDELINES.md` before you write anything. Treat them as the style contract: if a rule blocks what I asked for, say which rule and stop rather than working around it. When you finish, list every rule you had to interpret, and add any new rule you had to invent to `CONVENTIONS.md` in the same commit.

And to make it checkable rather than aspirational, every rule I can test has a test, and every rule I cannot test is listed as a convention in `TESTING.md` with the reason it is not enforced. A style rule that is neither tested nor listed does not exist.

## 6. Questions

1. Is plan -> run -> trace -> render the right split, and where does it break first as problems get bigger (more nodes, longer inputs, a 40-beat demo)?
2. Should `Plan` be validated at runtime by a schema, and what would you version: the plan, the trace, or both?
3. Given section 4, what would you move across the trust boundary, and what would you keep as human-only?
4. What is the smallest version of the pipeline you would ship: one problem, no automation, or the full loop with the gates?
5. Is the C#-mirror decision sound, or does it invite drift? Is there a cheaper mechanical way to keep two sources in step than the marker plus the golden?
6. If the C# should run, is 1.04 MB gzip and 245-664 ms on first open the right trade, given the panel is closed by default?
7. How would you structure the validator so it catches a wrong solution rather than a wrong-looking one?
8. What would you change in the layout rule or the view contract before adding a sixth view kind?
9. The listing edit is scratch and copies out as a file-shaped literal. Is that the right seam, or should the page own the file?
10. What is the next single change with the highest payoff?
