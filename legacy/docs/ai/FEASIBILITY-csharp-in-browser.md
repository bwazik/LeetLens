# Feasibility: running the C# in the browser

Scoped plan, not a build. Everything below was measured on this machine on
2026-12-02 with .NET SDK 10.0.404, the `wasm-tools` workload, Chromium via
Puppeteer, and the project's own production build. Where a number is taken from
a source instead of a run, it says so.

## What "running the C#" would mean

Today the C# listing is display-only: `SOURCE` (JavaScript) runs, and the C# is a
mirror pinned line for line against it (`display.test.ts`, `@js:` markers). Making
it run means the beats come from the C# and the JavaScript either stops running
or becomes the cross-check. That is a change of which language owns the trace, not
a change of the drawing: `Plan.steps` keeps its shape and the renderer stays.

## What has to be added

1. Toolchain: .NET SDK plus the `wasm-tools` workload. Measured here: SDK 10.0.404
   installs in 8.6 s from `dot.net/v1/dotnet-install.sh`; `dotnet workload install
wasm-tools` takes 18.3 s and brings ~930 MB of Emscripten packs (Sdk 558 MB,
   Cache 280 MB, Node 92 MB); the whole `~/.dotnet` is 1.7 GB.
2. A C# project. One assembly with one `[JSExport]` method per problem is enough;
   `AllowUnsafeBlocks` is required (JSExport generates unsafe code).
3. A build step: `dotnet publish -c Release -r browser-wasm` (14.4 s warm on this
   machine, from a restored project) producing an `AppBundle` of 3.4 MB on disk.
4. The bundle served from the app (`public/csharp/`), imported dynamically the
   first time the panel is opened, and a TS bridge: `dotnet.create()` ->
   `getAssemblyExports()` -> call -> `JSON.parse` into `Step[]` -> validate against
   the existing contract before rendering.
5. A recorder in C#: beat calls, notes, and the value capture the JS recorder does
   today, plus a JSON writer. Reflection-based `System.Text.Json` does **not** work
   under the trimmed wasm build (measured: `JsonSerializerIsReflectionDisabled` at
   the first call); the options are source-generated `JsonSerializerContext` or a
   hand-written writer (what the probe uses).

## Measured cost

Probe: a minimal browser-wasm console app exporting one method that runs 394 and
returns the beats as JSON, served as static files, loaded in Chromium 1280x1100,
CPU unthrottled and throttled 4x.

| Thing                                      | Measured                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Files the page fetches                     | `dotnet.js` 37.9 kB, `dotnet.boot.js` 3.6 kB, `dotnet.native.js` 215 kB, `dotnet.runtime.js` 198 kB, `dotnet.native.wasm` 1.48 MB, `System.Private.CoreLib.wasm` 1.01 MB, `System.Runtime.InteropServices.JavaScript.wasm` 40 kB, `System.Collections.wasm` 7.4 kB, `app.wasm` 6.4 kB, `app.runtimeconfig.json` 2.4 kB |
| Total, raw                                 | 3,000,807 B (3.0 MB)                                                                                                                                                                                                                                                                                                   |
| Total, gzip -9                             | 1,090,013 B (1.04 MB)                                                                                                                                                                                                                                                                                                  |
| Extra unless disabled                      | `dotnet.native.js.symbols` 181.5 kB raw / 47 kB gzip, fetched by default                                                                                                                                                                                                                                               |
| Boot: import to exports ready, CPU x1      | 245 ms                                                                                                                                                                                                                                                                                                                 |
| Boot: CPU x4 (a mid-range laptop, roughly) | 664 ms                                                                                                                                                                                                                                                                                                                 |
| First call on 394                          | 10.6 ms at x1, 26.6 ms at x4                                                                                                                                                                                                                                                                                           |
| Warm call on 394                           | 0.6 ms at x1, 1.0 ms at x4                                                                                                                                                                                                                                                                                             |
| Answer check                               | `2[abc]3[cd]ef` returns `abcabccdcdcdef` from the C#, the same string the JS returns                                                                                                                                                                                                                                   |
| Current app first load (this build)        | 441,839 B raw over the wire, 139 kB gzip (CSS 5.8 + 70.3 + 62.9 kB)                                                                                                                                                                                                                                                    |
| Cost when the panel is never opened        | 0 bytes, 0 ms (dynamic import on open)                                                                                                                                                                                                                                                                                 |

Notes on the numbers: the probe server sent files uncompressed, so "raw" is what
the browser actually transferred and "gzip" is what a normal CDN would send. The
boot times are local, with no network: on a real connection add the transfer of
~1.04 MB gzip. Single-threaded runtime: no COOP/COEP headers were needed. Threads
and WasmAOT were **not** measured; AOT trades several more MB for speed and needs
the same toolchain.

## How JS and C# would run on the same input

One page, one input, two runs, in this order:

1. The input changes; the app asks the C# bridge for the beats
   (`exports.Program.Run(problem, input)` -> JSON) and renders them.
2. The JavaScript `SOURCE` keeps running only in tests, where both traces are
   compared step for step. That comparison is the thing the `@js:` markers and
   `display.test.ts` do today, done at run time instead of pinned text.

So the marker scheme (`// @js:<n>`) disappears: with the C# running, a C# line
number is the step line, and `stripMarker`/`display.declaration` go with it.

## What breaks

- **Trimming and reflection.** Measured failure above. Every serializer use has to
  be source-generated or hand-written, and the failure mode is a runtime exception
  in the browser, not a build error.
- **The mirror contract.** `display.test.ts` pins the C# to a stored copy and the
  contract test asserts every step line is mirrored by a shown line. Both invert:
  the C# becomes the source, the JS becomes the cross-check, and the markers go.
- **The panel's meaning.** "Display-only" is currently a promise in the docs, the
  tests and the UI. It becomes "runs, but does not write anything".
- **Startup.** First open of the panel costs 0.25-0.66 s of CPU plus the transfer,
  so the panel needs a loading state and the copy/edit buttons must be disabled
  until the runtime is ready.
- **A second toolchain in the repo.** Either `npm run check` starts requiring
  dotnet, or the 3.4 MB bundle is committed as a binary and rebuilt by hand.
- **Bundle size discipline.** 1.04 MB gzip is 7.8x the whole app today, for one
  panel that is closed by default.

## Maintenance cost per new problem

Today: one `SOURCE` string with markers, `WATCH`, `NOTES`, views, and a C# listing
pinned by a golden. Adding a problem is one file plus one listing.

With the C# running: the C# file gains beat calls, note strings and a JSON writer
(roughly the size of `SOURCE` plus notes, ~40-60 lines for these problems), the
`@js:` markers and their two tests go away, and the two goldens per approach
(trace + display) collapse into one trace golden plus the C# source itself as the
listing. Net: about the same lines per problem, one less invariant to pin, one
more toolchain to keep working, and every algorithm written once instead of twice.

## Recommendation

**No, not for this stage.** The gain is conceptual - the C# would be what runs -
and the cost is 1.04 MB gzip plus 0.25-0.66 s of CPU on first open, a second
toolchain in the repo, and the loss of the pinned-mirror guarantee that currently
makes the panel trustworthy by construction. The drawing would not change at all:
the renderer consumes `Step[]` either way.

It flips if the C# becomes the thing he wants to trust or change: if he starts
editing the listing and expects his edit to run, or wants to bring his own C# and
see it measured. In that case the scoped path is one problem (102), lazy-loaded,
single-threaded, source-generated JSON, the JS trace kept as a test-time
cross-check, and a loading state in the panel. Measured here as roughly a day of
work plus the toolchain, with the numbers above as the budget.
