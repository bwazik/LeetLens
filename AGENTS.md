<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:project-rules -->

# Agent Instructions - LeetLens

LeetCode problems with the algorithm's state measured, not narrated (Next.js 16, Supabase Postgres). Before any code, read the two governing files in the chain below, in the same session: `docs/ai/coding-standards.md` and `docs/ai/security-policy.md`. The rest of the chain is a founding read, done once, before the first change.

## The reading chain

Read once, in order, before the first change to the repo. Items 4 and 5 are the two governing files: they are read again, in the same session, for every change.

1. `docs/ai/context.md` - project identity, the stack, the two halves of a problem page (Supabase words × demo folder), critical rules, environment variables.
2. `docs/ai/roadmap.md` - what is done, what is open (start with the red #394/#208 goldens), and the suggested order.
3. `docs/ai/architecture.md` - modules, data flow, the trace engine, migrations, module boundaries, the known contradictions.
4. `docs/ai/coding-standards.md` - **governing file: read in the same session, every change.** Boundaries, plan/demos rules, routes, SQL, comments, naming.
5. `docs/ai/security-policy.md` - **governing file: read in the same session, every change.** Who gets in, the admin session, the database boundary, running demo code, the gaps.
6. `docs/ai/testing-policy.md` - how you establish that the work works (gates, goldens, the two suites, the known red baseline).
7. `docs/ai/release-policy.md` - running it, seeding, publishing a problem, rollback.
8. `docs/ai/glossary.md` - what the terms mean as they are used in the code.
9. `docs/ai/adding-a-problem.md` - how a new problem is written by hand/agent, and what to prevent.

## Reading by kind of change

| Kind of change | Read first | Then look at |
| --- | --- | --- |
| any code | `coding-standards.md` and `security-policy.md`, in the same session | the rest of the chain once, then the file you are changing, in full |
| a new problem or approach | `adding-a-problem.md`, then the governing pair | the fixture demo in `scripts/seed/fixtures/twoSum167/`, `scripts/seed/patterns.ts`, `scripts/publish-problem.ts` |
| a demo's views, notes or beats | `coding-standards.md` §3–4, `testing-policy.md` §2.1 | the folder's `views.ts`/`source.ts`, `src/lib/plan.ts`, the gates in `scripts/gates-core.ts` |
| the player or a view component | `architecture.md` §4–5, `coding-standards.md` §3 | `src/player/Player.tsx`, `src/components/ViewSpecRenderer.tsx`, the view's test |
| SQL or the database shape | `architecture.md` §7, `coding-standards.md` §6 | the newest file in `supabase/migrations/`, `src/lib/problems/queries.ts` |
| admin, auth or a write route | `security-policy.md` §1–2, `coding-standards.md` §5 | `src/middleware.ts`, `src/app/admin/actions.ts`, `src/lib/admin/session.ts` |
| a Next.js API, config or upgrade | the matching guide in `node_modules/next/dist/docs/` | `next.config.ts`, `src/app/layout.tsx` |

## The governing rule

**Any agent that writes code must have read `docs/ai/coding-standards.md` and `docs/ai/security-policy.md` first, in the same session.** If it has not read them, it does not write code and does not write a migration. Reading is not optional and cannot be delegated.

**One meaning, three levels.** Those two files are the governing pair: read together, in the same session, whatever the change is. A row in the table above is the minimum on top of them for that kind of change. The full chain is a founding read, done once, not a checklist to repeat for every edit.

## Quick rules

- The code is the truth. If a document disagrees with the code, fix the document in the same commit.
- Do not invent a view kind, a tone, an endpoint, a column or a feature. What is not in the code does not exist.
- `src/player/` and `src/components/` never name a problem. A scratch demo folder (`.authoring/`) imports only its own files and `src/lib`; nothing in `src/` imports a scratch folder.
- Only `src/lib/problems/queries.ts` reads the `problems` table; the Supabase service-role client stays server-only.
- Displayed code is executed code: one `SOURCE` string, `// @step` markers, notes filled from the recorded run. No hand-typed numbers in notes, no hand-passed line numbers. Demo code ships only as published bundles in the database, never as repo folders.
- Never loosen a gate, edit a golden unread, or change a demo to make a check pass. Fix the demo, or report that it does not draw honestly.
- Never edit an applied migration. A new change is a new file with its own timestamp prefix; problem rows and traces go through `scripts/publish-problem.ts`.
- Secrets live in `.env.local` only, and must not appear in chat, a commit or a document. No secret reaches a browser.
- No "done" without typegen + typecheck + lint and a real run of the path that changed (gates for a demo, the page played for a view). Known exception, stated plainly: `test:ci` is red on #394/#208 goldens until roadmap item 1 is fixed — name it, never hide it.
- When documents disagree: the SQL in `supabase/migrations/` wins for the database, the code wins for the code. Fix the document, never argue with the source.
- Reading a document is not verification. The proof is the gate run, the build, or the played page.

<!-- END:project-rules -->
