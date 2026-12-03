# The previous app (Vite)

A full copy of the Vite app as of commit `a0f03ca`, from https://github.com/bwazik/LeetLens.

It is here because it holds the core the new app reuses:

- `src/player/` — the Player component: code panel with line highlight, next/prev/auto/reset, keyboard shortcuts.
- `src/styles/player.css`, `src/styles/views.css` — the player and view styling.
- `src/components/views/` — the view kinds the renderer draws (array, grid, tree, graph, groups, trie, queue, stack, heap, linked list, map, scalar).
- `src/lib/` — the plan and trace types, zod schemas, the recorder.
- `src/demos/` — 34 problem folders, each with its approaches, input, views, examples, provenance and goldens, plus `src/demos/__golden__/`.
- `scripts/` — the generator (`generate.mjs`, `llm/`, `sandbox.ts`) and the gates (`gates.mjs`, `gates-core.ts`, `gate-folder.mjs`) with their tests.
- `src/generate/` — the generate screen; it becomes an admin tool in the new app.
- `docs/` — the design notes and handoff documents.

Replaced by the new app: `index.html`, `vite.config.ts`, `src/App.tsx`, `src/main.tsx`, `src/shell/`.

`legacy/` is excluded from the Next.js build in `tsconfig.json`, so it can stay here while the port happens. Traces from these demos get imported into Postgres; the folders themselves are not served to the browser.
