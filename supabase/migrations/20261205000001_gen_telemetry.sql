-- Generator telemetry (plan Revision 4, section 9). Append-only except provider_state.
-- Written only by the generator through the service_role key. Nothing here is read by a page.
--
-- gate_runs: the table from the init migration was never written by any code, so its
-- columns are replaced rather than extended. This drops it; run this only after
-- checking that `select count(*) from public.gate_runs` is 0 on the target database.

drop table if exists public.gate_runs;

create table public.gen_runs (
  id uuid primary key default gen_random_uuid(),
  number int not null,
  mode text not null check (mode in ('new', 'add-approach')),
  status text not null default 'running'
    check (status in ('running', 'verified', 'published', 'failed', 'needs-owner')),
  router text not null default 'v2',
  call_budget int not null,
  calls_used int not null default 0,
  facts_hash text,
  spec_hash text,
  compiler_version text,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create table public.gen_calls (
  id bigserial primary key,
  run_id uuid references public.gen_runs (id) on delete cascade,
  attempt int,
  stage text check (stage in ('propose', 'draft', 'repair', 'redraft', 'degrade')),
  provider text,
  model text,
  resolved_model text,
  tier int,
  prompt_hash text,
  prompt_tokens int,
  completion_tokens int,
  latency_ms int,
  finish_reason text,
  error_class text check (error_class in ('RATE_MINUTE', 'RATE_DAY', 'OUTAGE', 'AUTH', 'TRUNCATED', 'BAD_OUTPUT')),
  error_text text,
  raw text,
  created_at timestamptz not null default now()
);

-- The router sums tokens over the last 60 seconds and the current UTC day per tier.
create index gen_calls_tier_time_idx on public.gen_calls (provider, model, created_at desc);
create index gen_calls_run_idx on public.gen_calls (run_id, attempt);

create table public.gate_runs (
  id bigserial primary key,
  run_id uuid references public.gen_runs (id) on delete cascade,
  attempt int,
  check_id text not null,
  ok boolean not null,
  skipped boolean not null default false,
  signature text,
  message text,
  ms int,
  created_at timestamptz not null default now()
);

create index gate_runs_run_idx on public.gate_runs (run_id, attempt);

create table public.provider_state (
  provider text not null,
  model text not null,
  state text not null default 'ok' check (state in ('ok', 'cooling', 'exhausted', 'disabled')),
  until timestamptz,
  last_error text,
  updated_at timestamptz not null default now(),
  primary key (provider, model)
);

alter table public.gen_runs       enable row level security;
alter table public.gen_calls      enable row level security;
alter table public.gate_runs      enable row level security;
alter table public.provider_state enable row level security;

-- No policies on purpose, as in the init migration: only service_role touches these.
revoke all on public.gen_runs, public.gen_calls, public.gate_runs, public.provider_state
  from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
