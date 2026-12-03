# CONVENTIONS

## Versions (verified 2026-12-02)

Every version below was read from the registry with `npm view <pkg> version` on
2026-12-02 and pinned exactly in `package.json`. No beta, rc or canary.

| Package                         | Version                                               |
| ------------------------------- | ----------------------------------------------------- |
| node                            | 22.23.5 (engines: `>=22.12.0`)                        |
| react / react-dom               | 19.3.1                                                |
| motion                          | 14.14.0                                               |
| vite                            | 8.4.0                                                 |
| @vitejs/plugin-react            | 6.3.0                                                 |
| tailwindcss / @tailwindcss/vite | 4.3.5                                                 |
| typescript                      | 5.9.3 (see DECISIONS: 7.0.2 breaks typescript-eslint) |
| vitest                          | 5.1.2                                                 |
| jsdom                           | 31.0.1                                                |
| @testing-library/react / dom    | 16.3.3 / 10.4.2                                       |
| eslint / @eslint/js             | 10.16.0 / 10.0.1                                      |
| typescript-eslint               | 8.74.0                                                |
| eslint-plugin-react-hooks       | 7.1.1                                                 |
| eslint-plugin-react-refresh     | 0.5.8                                                 |
| globals                         | 17.15.0                                               |
| prettier                        | 3.10.1                                                |
| @types/react / @types/react-dom | 19.3.3 / 19.3.0                                       |

Docs read before writing code: <https://tailwindcss.com/docs/installation/using-vite>
(Tailwind v4 is CSS-first: `@tailwindcss/vite` plugin, `@import "tailwindcss"`,
no config file) and <https://motion.dev/docs/react-quick-start> (the package is
`motion`, imported from `motion/react`).

`package-lock.json` is committed. Bump versions in a dedicated commit and update
this table with the new date.

## Commands

```bash
npm run dev           # dev server, port 5173
npm run check         # the gate: typecheck + lint + test + build
npm run typecheck     # tsc --noEmit
npm run lint          # eslint .
npm run test          # vitest run
npm run build         # tsc --noEmit && vite build
npm run format        # prettier --write .
npm run format:check  # prettier --check .
```

## Folders

```
src/lib/         no React except the hook: plan.ts, demo.ts, trace/, motion.ts, use-live-plan.ts
src/components/  views/, states/, ErrorBoundary, ViewSpecRenderer
src/player/      Player, Controls
src/shell/       VisualizerShell, ApproachRow: the page, not the drawing
src/demos/       one folder per problem, plus the registry and cross-problem tests
src/test/        test setup (jsdom stubs, cleanup)
docs/ai/         AI docs
docs/ai/screenshots/  the images referenced by README
```

Rule of thumb: `src/lib` must be importable by a test in a node environment.
Anything that imports React goes in `components`, `player` or `demos`.

## Naming

- Components: `PascalCase.tsx`, named exports except `App`, `Player` and
  `VisualizerShell` which are default exports (lazy loading and route-level entries).
- Hooks: `useSomething`, in `src/lib` when they are not component-specific.
- Types: `PascalCase`. Type-only imports use `import type` (`verbatimModuleSyntax`
  is on).
- Plan files: `<problemSlug>.ts` in `src/demos`, exporting `CODE`, `INPUT`,
  `buildPlan()` and `plan`.
- Markers: lowercase, hyphenated, describe the action not the line:
  `push-count`, `pop-str`, `repeat`, `combine`, `letter`.
- CSS: tokens `--kebab-case`, classes `block__element--modifier`.

## Code style

- Prettier with the committed `.prettierrc.json` (100 columns, double quotes,
  trailing commas). ESLint flat config with `js.recommended`,
  `typescript-eslint recommended`, `react-hooks recommended-latest`,
  `react-refresh`.
- Prefer explicit code over clever code, especially inside a demo: a reader
  should be able to follow the solution by eye.

## Commits

Small and scoped, message in the imperative: `add stack view`, `fix pointer
container`, `docs: record version check`. The initial import of this repository
is a single commit because the owner asked for exactly one to push.
