# LeetLens

Visual explanations for LeetCode problems. Each problem page keeps LeetCode's layout, and where LeetCode puts its IDE there is a player that walks the algorithm one step at a time: the array, the map, the pointers, the answer, at every beat of the code that actually ran.

Next.js (App Router) on Vercel, Supabase Postgres for the content, TypeScript throughout.

## What runs where

- `src/app/` — the App Router. `/` is the problemset, `/problems/[slug]/` is a problem with four tabs (description, visualization, editorial, solutions), `/admin/` is the one-password admin, `/api/admin/revalidate/` drops the cached pages after a write.
- `src/lib/problems/` — the only place that reads problems. Two `"use cache"` functions, tagged `problems` and `problem:<slug>`, so a page is built once and a write can expire exactly what changed.
- `src/lib/supabase/server.ts` — the service_role client. Server-only: importing it from a client component fails the build instead of shipping the key.
- `src/player/` and `src/components/` — the player and the views. They draw whatever plan they are handed and never name a problem.
- `src/demos/` — one folder per stored problem: its source, its trace, its views, its examples. The registry is `src/demos/index.ts`.
- `src/lib/trace/` and `src/lib/plan.ts` — run a demo's source, record every beat, and turn the recording into the plan the player replays.
- `scripts/` — the approach generator, its LLM chain, the gates, and the sandbox the model's code runs in. `scripts/gate-folder.ts` is the isolated half: no keys, a time limit, a lint and a typecheck.
- `supabase/migrations/` — the schema and the seed, applied in order.

## Commands

```bash
npm run dev          # the app on http://localhost:3000
npm run build        # production build; the problem pages print as static
npm test             # vitest: the app's tests and the scripts' tests
npm run test:ci      # the subset CI runs (see docs/TESTING.md)
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm run gates -- 1   # every gate on one problem, by id, prefix or number
npm run generate -- propose --number 191 --title "Number of 1 Bits"
npm run llm:smoke    # one live call per configured provider tier
```

`npm run generate -- run ...` spends provider credit only with `--live-go-ahead`, and writes into `src/demos/` through the same gates the tests run.

## The problems in the repo

<!-- problems:start -->

**42 problems, 50 approaches, 20 patterns.** Built from the registry by `src/demos/readme-block.ts`; rewrite it with `UPDATE_README=1 npx vitest run src/demos/readme.test.ts`.

- **1. Two Pointers** - 125 Valid Palindrome, 167 Two Sum II, 11 Container With Most Water
- **2. Sliding Window** - 3 Longest Substring Without Repeating, 76 Minimum Window Substring, 239 Sliding Window Maximum
- **3. Binary Search** - 33 Search in Rotated Sorted Array, 700 Search in a BST
- **4. Sorting** - 912 Sort an Array, 56 Merge Intervals
- **5. Recursion** - 509 Fibonacci Number
- **6. Backtracking** - 46 Permutations
- **7. Divide and Conquer** - 53 Maximum Subarray
- **8. Dynamic Programming** - 62 Unique Paths, 70 Climbing Stairs, 322 Coin Change, 72 Edit Distance
- **9. Greedy** - 55 Jump Game, 121 Best Time to Buy and Sell Stock
- **10. Breadth First Search** - 994 Rotting Oranges, 102 Level Order
- **11. Depth First Search** - 112 Path Sum, 200 Number of Islands
- **12. Topological Sort** - 851 Loud and Rich, 207 Course Schedule
- **13. Bit Manipulation** - 191 Number of 1 Bits, 136 Single Number
- **14. Math** - 9 Palindrome Number
- **15. Stack** - nothing yet
- **16. Hashing** - nothing yet
- **17. Strings** - nothing yet
- **18. Monotonic Stack** - 739 Daily Temperatures, 84 Largest Rectangle in Histogram
- **19. Design** - 155 Min Stack, 933 Number of Recent Calls, 150 Evaluate Reverse Polish Notation
- **20. Simulation** - 54 Spiral Matrix, 48 Rotate Image
- **Before the patterns** - 1 Two Sum, 217 Contains Duplicate, 206 Reverse Linked List, 394 Decode String, 215 Kth Largest Element, 208 Implement Trie, 684 Redundant Connection

<!-- problems:end -->

## Environment

Copy `.env.example` to `.env.local` and fill it in. The Supabase URL and service_role key are required for any page that reads a problem; `AUTH_SECRET` signs the admin session; `ADMIN_PASSWORD_HASH` is the scrypt hash `scripts/hash-password.mjs` prints; the three provider keys feed the generator's chain; `GITHUB_TOKEN` lets the admin's AI panel dispatch the `ai-generate` workflow.

Nothing secret is committed, and nothing secret reaches a browser: the anon key is only used if a page ever needs it, and every read here happens on the server.
