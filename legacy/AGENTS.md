# AGENTS.md

The source of truth for anyone (human or AI) working in this repo. Read this
file first, then `docs/ai/README.md`. `CLAUDE.md` and
`.github/copilot-instructions.md` only point here.

## What this project is

A LeetCode solution visualizer. A plan says what to draw, measured code says
what actually happened. Starter scope: one problem (394. Decode String), three
views (array with pointer, stack, scalar card), one player.

Read `docs/ai/PROJECT.md` for scope, `docs/ai/ARCHITECTURE.md` for the trust
boundary, `docs/ai/CONVENTIONS.md` for versions and layout.

## The seven rules (verbatim, from the project owner)

> 1. اقرأ docs/ai/README.md قبل أي تعديل.
> 2. أي تغيير في الكود بيغيّر السلوك أو العقد أو الكومبوننتس لازم يحدّث الملف المناسب في نفس الـ commit.
> 3. قبل ما تقول خلصت، شغّل `npm run check` (typecheck + lint + test + build) وماتقولش خلصت وهو فاشل.
> 4. آخر كل جلسة، أضف سطور في docs/ai/LOG.md.
> 5. ماتضيفش dependency من غير سؤال.
> 6. القواعد اللي قلتهالك قبل كده (الـ renderer مفيهوش أي اسم من 394، الملاحظات بـ {placeholders}، ids ثابتة، Worker فقط لتنفيذ الكود) تتنقل حرفياً هنا.
> 7. لو تعليمات غامضة أو متضاربة، اسأل.

English rendering of the same rules:

1. Read `docs/ai/README.md` before changing anything.
2. A code change that alters behaviour, the contract, or the components must
   update the matching doc in the same commit.
3. Before saying you are done, run `npm run check` (typecheck + lint + test +
   build). Never claim done while it fails.
4. At the end of every session, append to `docs/ai/LOG.md`.
5. Do not add a dependency without asking.
6. The earlier rules, carried over verbatim:
   - the renderer contains no name from problem 394,
   - notes are `{placeholders}` filled from measured state,
   - ids are stable across steps,
   - a Worker is the only place code execution may happen.
7. If instructions are ambiguous or contradictory, ask.

## Hard rules that follow from rule 6

- `src/player/**` and `src/components/**` must not mention any problem, any
  variable of a problem, or any line of a solution. All of that lives in a plan
  file under `src/demos/`.
- A note is a template. `curStr = "{curStr}"` is filled by the recorder from
  measured state. No note may contain a value written by hand.
- Object ids come from the recorder's `WeakMap`, so the same array or object
  keeps its id between steps. Views rely on that to animate instead of
  remounting.
- Nothing executes user or model code in this app yet. When it does, it runs in
  a Web Worker (or QuickJS-wasm), never on the main thread and never on a
  server without a real sandbox.

## Commands

```bash
npm run dev        # http://localhost:5173
npm run check      # typecheck + lint + test + build + e2e  (the gate)
npm run test       # vitest
npm run e2e        # playwright; needs `npx playwright install chromium` once
npm run lint       # eslint
npm run format     # prettier
```

## Layout

```
AGENTS.md                  this file
CLAUDE.md                  pointer to this file
.github/copilot-instructions.md   pointer to this file
README.md                  for humans: run it, commands, screenshot
docs/ai/                   the AI-facing docs (start at README.md)
src/lib/                   trace.ts (measurement), plan.ts (contract), motion.ts
src/components/            views + states + error boundary (problem-agnostic)
src/player/                Player and Controls (problem-agnostic)
src/demos/                 one file per problem: code, steps, views
```
