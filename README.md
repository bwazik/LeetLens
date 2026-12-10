# LeetLens

Visual explanations for LeetCode problems. Each problem page keeps LeetCode's layout, and where LeetCode puts its IDE there is a player that walks the algorithm one step at a time: the array, the map, the pointers, the answer, at every beat of the code that actually ran.

Next.js (App Router) on Vercel, Supabase Postgres for the content, TypeScript throughout.

## What runs where

- `src/app/` — the App Router. `/` is the problemset, `/problems/[slug]/` is a problem page (description / editorial / solutions tabs, player always in the right pane), `/admin/` is the one-password admin, `/api/admin/revalidate/` drops the cached pages after a write, `/api/trace/` runs a published demo bundle for a visitor's own input.
- `src/lib/problems/` — the only place that reads the database (problem text and published traces). Cached reads tagged `problems` and `problem:<slug>`, so a page is built once and a write can expire exactly what changed.
- `src/lib/supabase/server.ts` — the service_role client. Server-only: importing it from a client component fails the build instead of shipping the key.
- `src/player/` and `src/components/` — the player and the views. They draw whatever plan they are handed and never name a problem.
- Published traces live in Supabase (`approaches`/`traces`): each problem's finished example plans plus a bundled demo module the trace endpoint executes. Demo folders are authoring scratch (`.authoring/`, gitignored) — gated and published by `scripts/publish-problem.ts`, never shipped or committed.
- `src/lib/trace/` and `src/lib/plan.ts` — run a demo's source, record every beat, and turn the recording into the plan the player replays.
- `scripts/` — the gates a new problem must pass, the sandbox its code runs in while being checked, and the publisher. `scripts/gate-folder.ts` is the isolated half: no keys, a time limit, a lint and a typecheck. New problems are written in scratch folders (by hand or a coding agent), gated, and seeded to Supabase by `npm run publish` — no git push or deploy per problem. There is no LLM generation pipeline.
- `supabase/migrations/` — the schema and the seed, applied in order.

## Commands

```bash
npm run dev          # the app on http://localhost:3000
npm run build        # production build; the problem pages print as static
npm test             # vitest: the app's tests and the scripts' tests
npm run test:ci      # the subset CI runs (see docs/ai/testing-policy.md)
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm run publish -- --folder .authoring/<folder> --skip-seed   # gate a scratch problem (no writes)
npm run gates:folder -- <folder-or-path>   # gates only
```

## The problems in the repo

<!-- problems:start -->

**42 problems, 50 approaches, 17 patterns.** Regenerated from Supabase by `scripts/publish-problem.ts`; the live list is the problemset on the site.

- **1. Two Pointers** - 11 Container With Most Water, 125 Valid Palindrome, 167 Two Sum II
- **2. Sliding Window** - 3 Longest Substring Without Repeating, 76 Minimum Window Substring, 239 Sliding Window Maximum
- **3. Binary Search** - 33 Search in Rotated Sorted Array, 700 Search in a BST
- **4. Sorting** - 56 Merge Intervals, 217 Contains Duplicate, 912 Sort an Array
- **5. Recursion** - 509 Fibonacci Number
- **6. Backtracking** - 46 Permutations
- **7. Divide and Conquer** - 53 Maximum Subarray
- **8. Dynamic Programming** - 62 Unique Paths, 70 Climbing Stairs, 72 Edit Distance, 322 Coin Change
- **9. Greedy** - 55 Jump Game, 121 Best Time to Buy and Sell Stock
- **10. Breadth First Search** - 102 Level Order, 994 Rotting Oranges
- **11. Depth First Search** - 112 Path Sum, 200 Number of Islands
- **12. Topological Sort** - 207 Course Schedule, 851 Loud and Rich
- **13. Bit Manipulation** - 136 Single Number, 191 Number of 1 Bits
- **14. Math** - 9 Palindrome Number
- **15. Monotonic Stack** - 84 Largest Rectangle in Histogram, 739 Daily Temperatures
- **16. Design** - 150 Evaluate Reverse Polish Notation, 155 Min Stack, 933 Number of Recent Calls
- **17. Simulation** - 48 Rotate Image, 54 Spiral Matrix
- **Before the patterns** - 1 Two Sum, 206 Reverse Linked List, 208 Implement Trie, 215 Kth Largest Element, 394 Decode String, 684 Redundant Connection
<!-- problems:end -->

## Environment

Copy `.env.example` to `.env.local` and fill it in. The Supabase URL and service_role key are required for any page that reads a problem; `AUTH_SECRET` signs the admin session; `ADMIN_PASSWORD_HASH` is the scrypt hash `scripts/hash-password.mjs` prints.

Nothing secret is committed, and nothing secret reaches a browser: the anon key is only used if a page ever needs it, and every read here happens on the server.
