# release-policy - LeetLens

## 1. The current shape

- Public GitHub repo: `bwazik/LeetLens`, one branch `main`. Commits follow the house rule: one step, one commit, named for what changed for the reader of the site (`docs/ai/coding-standards.md` §7–8; the old `docs/CONVENTIONS.md` is folded in there).
- **CI is GitHub Actions** (`.github/workflows/ci.yml` on every push/pull request) plus a manual `backfill-text.yml` dispatch. **There is no deploy config in the repo** (no `vercel.json`): `README.md` states the running shape — Next.js on Vercel, Supabase Postgres — and the env names in `context.md` are the contract with it.
- Publishing a problem is a data act, not a deploy: a published `problems` row becomes a static page at the next build/cache expiry, and `POST /api/admin/revalidate` expires cached pages immediately after a write.

## 2. Requirements

| Item           | What the repo shows                                                                                                                                                                                             |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node           | 22 in CI (`actions/setup-node@v4`, `node-version: 22`, npm cache). Local runs on Node 24 also work, with engine warnings from `jsdom` (wants `^22.22.2 \|\| ^24.15.0 \|\| >=26`) — CI's clean signal is Node 22 |
| Environment    | the table in `context.md`; copy `.env.example` to `.env.local`                                                                                                                                                  |
| Database       | Supabase Postgres; migrations in `supabase/migrations/` applied in filename order                                                                                                                               |
| Secrets for CI | the compile-only build step sets placeholder Supabase env itself; no real secret is needed (or wanted) in CI                                                                                                    |

## 3. Running it (in order)

```bash
npm ci
npx next typegen        # generated route types; needed before typecheck on a fresh tree
cp .env.example .env.local   # then fill it in
npm run dev             # http://localhost:3000
```

Production-shaped checks and the build CI performs:

```bash
npm run typecheck && npm run lint && npm run test:ci
npx next build --experimental-build-mode=compile   # CI's build; dummy env is set by the workflow
npm run build && npm start                          # full build/start — needs the real Supabase env
```

Content operations:

```bash
npm run publish -- --folder .authoring/<folder> --pattern "Two Pointers"  # gate + seed one problem
npm run gates:folder -- <folder-or-path> [--record]                     # gates only, no seeding
npm run backfill                                                        # fill empty statement fields on live rows
```

## 4. Release rules

1. **Migrations before the code that needs them, in order.** A new file with its own timestamp; never edit an applied one. Content seeding is `npm run publish` (per problem) and `npm run backfill` (text fields), not migrations; shape changes are migrations.
2. **A problem is live when its row is published and its traces are seeded.** Row alone → a statement page with "No trace yet". No code deploy is involved in either: publish seeds the database, then revalidate (or rebuild) so cached pages pick it up.
3. **Pushing goes to `main`.** There are no release branches in the repo's history; the review is the gates + CI + a human. CI (`ci.yml`) is the gate: install → typegen → typecheck → lint → `test:ci` → compile-only build.
4. **Before pushing**: the checklist in `testing-policy.md` §3 for the part that changed, on the last version of the work. A red `test:ci` must be named in the commit/PR description, never quietly regenerated. (Demo quality is enforced at publish time; CI covers the machinery — see `testing-policy.md`.)
5. **One step, one commit.** The removed generator's commits named problem + approaches ("LeetLens AI: …"); manual commits use the same vocabulary: what changed for the reader, not which files moved.

## 5. Checklist before a release

- [ ] `git status` is clean apart from the intended change; no `.env.local`, `node_modules/`, `.next/` or `.generate-debug/` inside the commit.
- [ ] `npx next typegen`, `npm run typecheck`, `npm run lint` passed on the final tree.
- [ ] `npm run test:ci` result is known and stated (green, or exactly the pre-existing #394/#208 golden failures).
- [ ] If a problem was published/changed: its publish gates passed on the exact scratch folder seeded, and the recorded goldens were read.
- [ ] If SQL changed: the new migration applies in order on top of the previous ones; content was re-published, not hand-edited in the database.
- [ ] If a problem was added/changed: it was published (`npm run publish`), then revalidated or rebuilt, the page was opened once and played, and the scratch folder was deleted.
- [ ] `docs/ai/roadmap.md` updated with what landed (open items renumbered carefully — closed items keep their numbers, marked closed).

## 6. Rollback

- **Code**: `git revert` the commit, then rebuild/redeploy. Unpublishing a problem's row (`published = false`) takes its page off without deleting anything; re-publishing the previous scratch version (recovered from git history) restores its traces.
- **Cache**: if a bad page was published from a bad row, fix/unpublish the row and `POST /api/admin/revalidate` — no deploy needed.
- **Shape**: there is no automatic rollback. Any applied migration stays applied; undoing a shape change is a new forward migration with the reason in its header.
- **Data**: no backup is recorded in the repo (roadmap item 6). Before any migration or seed that touches existing rows beyond idempotent inserts, take a manual Supabase dump first and say where it went.

## 7. What is missing (and must not be promised)

- No automated deploy from this repo, no staging environment, no release channel (`version` in `package.json` is still `0.1.0`).
- No uptime monitoring or alerting configuration.
- No recorded state of the live Vercel/Supabase projects: env names, applied migrations, and published-row counts must be checked there, not inferred from `main`.
