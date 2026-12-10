# security-policy - LeetLens

This project publishes LeetCode statements and runs demo code on the server to build pages. The rules below describe what **is actually enforced in the code**, followed by the known gaps. Any agent that changes the project reads this file before writing code, together with `coding-standards.md` (the governing pair — see `AGENTS.md`).

## 1. Who can get in

| Surface                      | Proof                                                          | What it opens                                                                     |
| ---------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Public pages                 | none                                                           | published, undeleted problem rows only (`published = true`, `deleted_at is null`) |
| `/admin/*`                   | `ll_admin` session cookie (`src/lib/admin/session.ts`)         | the admin stub page and sign-out                                                  |
| `POST /api/admin/revalidate` | the same cookie, verified in the handler                       | dropping the `problems` cache tag                                                 |
| Publish/backfill scripts     | `SUPABASE_SERVICE_ROLE_KEY` in the environment (never printed) | writing problem and trace rows to the live database                               |

- The password is never stored or compared in plaintext product code paths: `ADMIN_PASSWORD_HASH` holds a **scrypt** hash (`src/lib/admin/password.ts`, created with `npm run hash-password`), verified at login.
- Login attempts are limited to **5 failures per 15 minutes per IP** (`src/lib/admin/rate-limit.ts`), answered with "Too many attempts. Try again in 15 minutes." The IP comes from `x-forwarded-for` (first value), `x-real-ip`, or `unknown` (`src/app/admin/actions.ts`).
- A successful login clears that IP's failure count and sets the cookie `httpOnly`, `sameSite: lax`, `path: /`, `secure` in production, `maxAge` = the session TTL.
- `next` after login is constrained to paths starting with `/admin` (`src/app/admin/actions.ts`); anything else lands on `/admin`.

### 1.1 The two fences on `/admin`

1. **Middleware** (`src/middleware.ts`, matcher `/admin/:path*`): everything under `/admin` except `/admin/login` redirects to the login page (with `?next=`) when the cookie does not verify.
2. **Server actions re-check**: `requireAdmin()` verifies the session again before any action runs. The middleware is the first fence, not the only one — a new admin action that skips `requireAdmin()` is a hole even though the middleware exists.

**How the chain is read (the same meaning is in `AGENTS.md` and `context.md`).** `coding-standards.md` and this file are the two governing files: read together, in the same session, whatever the change is. A row in the `AGENTS.md` table is the minimum on top of them. The full chain is a founding read, done once.

## 2. The session

- Cookie `ll_admin` = `<body>.<signature>`: the body is base64url JSON `{exp}`, the signature is HMAC-SHA256 keyed with `AUTH_SECRET` (`src/lib/admin/session.ts`). One algorithm, Web Crypto, so the same code runs in middleware (edge) and server actions (Node).
- TTL is **8 hours** (`SESSION_TTL_SECONDS`). Expiry is inside the signed body; tampering with either half fails verification.
- An unset `AUTH_SECRET` makes token creation/verification throw rather than degrade — login reports the missing variable instead of signing with nothing.
- **There is no server-side session revocation.** The cookie is stateless (no database, recorded in the file's own header comment): rotating `ADMIN_PASSWORD_HASH` does not invalidate live sessions; changing `AUTH_SECRET` invalidates all of them at once. Logout deletes the cookie client-side.

## 3. The database boundary

- All tables have **RLS enabled and no policies** (`20261203000001_init.sql:229-248`): `anon` and `authenticated` have every grant revoked. The app reads and writes as `service_role`, which bypasses RLS — so the database's whole defence is that the key never leaves the server.
- That is enforced at build time, not by convention: `src/lib/supabase/server.ts` imports `server-only`, so importing it from a client component fails the build instead of shipping the key.
- Reads are filtered in code, not by policy: `published = true` and `deleted_at is null` appear in every query in `src/lib/problems/queries.ts`. A row that is unpublished or soft-deleted does not exist for the site, whatever its other fields say.
- Row content is parsed with Zod on read (`problemContentSchema`); a malformed `content` JSONB fails loudly instead of rendering a partial statement.
- Seed scripts talk to PostgREST with the same service-role key and **never print it** (`scripts/publish-problem.ts` header). `SUPABASE_URL` there is a separate env name from the app's `NEXT_PUBLIC_SUPABASE_URL` — both spellings exist in order to keep scripts and app decoupled; do not "unify" them casually.

## 4. Running demo code (the trace boundary)

The player never executes visitor code, but the server executes published demo bundles to answer live inputs. Keep the boundary exactly where it is:

- **Published bundles only, loaded by slug.** `POST /api/trace` (`src/app/api/trace/route.ts`) loads a problem's bundle text from `traces.plan` in the database and evaluates it server-side (`src/lib/stored-trace.ts`) to call the demo's own `build(values)`. The request carries only a slug and field values as strings — **never code** — so there is no path for a visitor to supply source. Bundles are written only by `scripts/publish-problem.ts` holding the service-role key; a bundle that needs a module at runtime beyond the allow-listed `zod`/`zod/mini` throws.
- **Visitor inputs are values, not code.** Field texts are parsed by the demo's own input parser inside its bundle (the same parsers the gates exercised at publish time), with the demos' documented bounds; a parser throwing is the designed refusal, and the client shows its sentence.
- **Untrusted code goes through the sandbox.** `scripts/gate-folder.ts` runs a scratch folder's modules in a child process with an **empty environment** (no keys, no tokens), a wall-clock limit, and bounded output; the gates come back as data. Publishing always gates first, in that child, before anything is seeded.
- **Step ceilings bound the work.** The trace runner refuses a walk past its step ceiling (the gates pass their own; the endpoint's inputs are length-capped field strings, and the demo parsers enforce their picture limits), so a runaway walk fails with a sentence instead of eating the process.
- **No network from the trace.** Demo sources are pure functions of their arguments; there is no fetch in `src/lib/trace/` and a demo that needs one does not belong in a folder.

## 5. The browser surface

- Markdown (editorials, solutions) renders through `react-markdown` + `remark-gfm`: raw HTML in the source is not rendered as HTML. There is no `rehype-raw` in the dependency list — do not add one without a sanitisation decision recorded here.
- The single `dangerouslySetInnerHTML` in the app is the static pre-paint theme script in `src/app/layout.tsx` (a fixed string, no interpolated data). Any new use needs the same property: fully static, fully owned.
- Responses carry no secret: pages receive problem rows and finished plans as data. The service-role key, `AUTH_SECRET` and `ADMIN_PASSWORD_HASH` are read only in server code and scripts.
- The site sets no tracking cookies of its own; the only cookie the app sets is the admin session.

## 6. Network and secrets

- Transport security is the host's (Vercel/Supabase TLS); the app does not terminate TLS itself and has no recorded redirect/canonicalisation policy in the repo.
- All secrets live in `.env.local` (git-ignored). `.env.example` lists names only. The defaults in code are non-secret (URLs are env too). No password, hash, or key is written in code — `scripts/hash-password.mjs` prints a hash to stdout for the owner to paste into the deployment env, and that output must not be committed or pasted into chat.
- `.env*` is ignored except `.env.example`; `.generate-debug/` (the old generator's working folder) is also ignored and lifeless now.

## 7. Known gaps (not promises, this is the state of the code)

1. **No session revocation.** Stateless cookie (§2): a leaked `ll_admin` token is valid until its 8h expiry or an `AUTH_SECRET` rotation. There is no per-session kill switch and no record of live sessions.
2. **The login rate limit is in memory, per instance** (`src/lib/admin/rate-limit.ts` says so itself): a cold start clears it, each serverless instance counts alone, and the IP is whatever the first `x-forwarded-for` hop claims. It stops a script hammering one instance; it is not a distributed lockout.
3. **One password guards everything.** A single shared scrypt hash, no second factor, no accounts, no audit log of logins. Whoever holds the password holds the admin.
4. **The attempt limit's IP can be spoofed** behind a proxy that passes client-supplied `x-forwarded-for` through — the limiter then limits honour-system addresses.
5. **No CSRF token** on the login/logout server actions or the revalidate route; the reliance is `sameSite: lax` on the cookie plus the session check in each handler. A new route accepting form posts widens this.
6. **The `next` parameter is prefix-checked, not allow-listed** (`startsWith("/admin")`): `/admin/../` style values stay inside the admin area by construction, but any future handler that trusts `next` more broadly inherits the gap.
7. **Env-name discipline matters because there are two spellings of the Supabase URL.** The app reads `NEXT_PUBLIC_SUPABASE_URL`; the publish/backfill scripts read `SUPABASE_URL` (falling back to the NEXT_PUBLIC_ name). `.env.example` lists only names something reads — keep it that way, and set both spellings to the same project URL.
8. **CI green ≠ production build works** (`ci.yml` builds with dummy keys, compile-only). A data-read break (wrong table/column, bad env name) passes CI and fails only against the real Supabase project.
9. **No backup, no restore drill, no alerting recorded in the repo** for Supabase or the site (roadmap item 6). A deleted or corrupted `problems`/`traces` row is recoverable only by re-publishing from a recovered scratch folder (git history holds the pre-deletion folders; `approaches.source` holds each published source text) — there is no backup to restore from.
10. **`/admin` is a stub, so there is no UI write path to audit** — but also no UI guardrail: problem text is changed by scripts or direct database access, entirely outside this codebase's checks beyond the seed scripts' idempotence.

## 8. What no agent may do

- Import `src/lib/supabase/server.ts` from a client component, or read `SUPABASE_SERVICE_ROLE_KEY` / `AUTH_SECRET` / `ADMIN_PASSWORD_HASH` anywhere but server code and scripts.
- Read `.env.local`, print any secret or password hash, or put one in a commit, a document, or chat.
- Feed visitor-, model-, or network-supplied code into the trace endpoint or `runProgram`; the endpoint executes only bundles loaded by slug from the database, and untrusted scratch code is gated only through `scripts/gate-folder.ts`.
- Add a route or server action under `/admin` (or a write route anywhere) without the session check, in the handler itself.
- Edit an applied migration, hard-delete problem rows, or remove the `published`/`deleted_at` filters from the read queries.
- Weaken the gates or fixture tests, hand-edit published payloads, or record a golden unread to make a check pass (`testing-policy.md` §4).
- Claim a validation happened (login refused, gate passed, migration applied) without running the thing that proves it.
