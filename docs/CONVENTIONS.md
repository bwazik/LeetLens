# Conventions

## Where a thing is allowed to live

- A page reads problems through `src/lib/problems/queries.ts`. Nothing else queries the `problems` table.
- The Supabase client is imported only by server code. `server-only` makes a client import a build error rather than a leaked key.
- `src/player` and `src/components` never name a problem. A problem name there is a leak; a test checks it.
- A demo folder imports its own files and `src/lib`, never another demo folder and never the registry. The registry is the only place folders meet.
- Nothing secret is committed and nothing secret reaches a browser: `.env*` is ignored except `.env.example`.

## Naming and shape

- Files are `kebab-case` for folders and `PascalCase` for components; a demo folder is `camelCase` and matches its id.
- A plan is data. The player takes a plan and returns markup; it does not fetch, and it does not know where the plan came from.
- Comments explain why, not what. A comment that restates the line below it is noise.

## Commits

One step, one commit, in the plan's vocabulary. The message says what changed for the person reading the site, not which files moved.

## The plan itself

The build plan is a File, in Arabic with English technical terms, one step at a time, and every step ends at the owner's approval. This repository follows that plan; it does not get ahead of it.
