# Architecture

The app is a Next.js App Router project on Vercel, with Supabase Postgres behind it. Every read and write happens on the server; the browser receives HTML and the finished data a page needs, never a key.

## Layers

```
src/app/          routes: pages, the admin, the revalidate route, the AI panel's routes
src/lib/problems/ the only reader of the problems table (cached, tagged)
src/lib/supabase/ the service_role client (server-only)
src/lib/trace/    runs a demo's source and records every beat
src/lib/plan.ts   turns a recording into the plan the player replays
src/player/       the player: one plan in, a stepper out
src/components/   the views the player draws, plus the site chrome
src/demos/        one folder per problem: source, views, examples, provenance
```

The rule that keeps this from drifting: `src/player` and `src/components` never name a problem. They draw whatever plan they are given. A problem's name lives only in its own folder and in the registry, and a test holds that line.

## Reading a problem

`src/lib/problems/queries.ts` has two `"use cache"` functions:

- `listProblemSlugs()` — the slugs the router may build, tagged `problems`.
- `getProblem(slug)` — one published, undeleted row with its tags, tagged `problems` and `problem:<slug>`.

Both use `cacheLife("days")`, which is the floor, not the plan: the tag is what keeps a page honest. `generateStaticParams` reads the slugs, so publishing a row publishes a page, and the build prints those pages as static.

The page itself holds no dynamic API. That is what lets a problem page be prerendered, and it is why the admin lives behind its own session check instead of a cookie read on the public side.

## Writing, and the cache

The admin writes with the same service_role client, on the server, behind a signed session cookie. After a write it calls `POST /api/admin/revalidate`, which runs `revalidateTag("problems", "max")`: every entry carrying the tag expires and the next request rebuilds the page from the database. No deploy, no restart.

`updateTag` is the server-action form of the same idea; inside a route handler Next 16 throws, so the route uses `revalidateTag`.

## From source to a drawn step

A demo folder holds TypeScript source with `// @step` markers. `src/lib/trace` runs that source in a sandbox, records one beat per marker with the state it saw, and `toPlan` turns the recording into a plan: `code`, `views`, `layout`, and `steps`. The player is a pure function of that plan, so the same plan renders in a test, in a build, and in the browser.

Nothing in the plan is computed in the browser: the demo's plan is built on the server and handed to the client component as data.
