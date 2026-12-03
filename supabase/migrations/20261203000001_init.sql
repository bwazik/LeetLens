-- LeetLens v1 schema.
--
-- Ten tables, as the plan lays them out. Everything is read and written from the
-- server with the service_role key; there is no anon or authenticated access, so
-- every table gets RLS enabled and no policies at all. service_role bypasses RLS.

create extension if not exists "pgcrypto";

-- Shared trigger: keep updated_at honest without app code.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------- problems
create table public.problems (
  id uuid primary key default gen_random_uuid(),
  leetcode_number integer not null,
  slug text not null,
  title text not null,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  content jsonb not null default '{}'::jsonb,   -- statement, examples, constraints
  editorial text,
  leetcode_url text,
  published boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint problems_number_key unique (leetcode_number),
  constraint problems_slug_key unique (slug)
);

create index problems_live_idx on public.problems (published, leetcode_number)
  where deleted_at is null;

create trigger problems_updated_at before update on public.problems
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- approaches
create table public.approaches (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems (id) on delete cascade,
  slug text not null,
  name text not null,
  idea text,
  time_complexity text,
  space_complexity text,
  source text,                                  -- the reference code shown beside the trace
  source_language text not null default 'typescript',
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint approaches_problem_slug_key unique (problem_id, slug)
);

create index approaches_problem_idx on public.approaches (problem_id, position);

create trigger approaches_updated_at before update on public.approaches
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- traces
-- One trace per approach in v1: the plan plus the op log the player replays.
create table public.traces (
  id uuid primary key default gen_random_uuid(),
  approach_id uuid not null references public.approaches (id) on delete cascade,
  schema_version integer not null default 1,
  plan jsonb not null,
  op_log jsonb not null,
  beat_count integer not null default 0,
  byte_size integer not null default 0,
  source_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint traces_approach_key unique (approach_id)
);

create trigger traces_updated_at before update on public.traces
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- tags
create table public.tags (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  name text not null,
  created_at timestamptz not null default now(),
  constraint tags_slug_key unique (slug)
);

create table public.problem_tags (
  problem_id uuid not null references public.problems (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (problem_id, tag_id)
);

create index problem_tags_tag_idx on public.problem_tags (tag_id);

-- ---------------------------------------------------------------- companies
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  name text not null,
  created_at timestamptz not null default now(),
  constraint companies_slug_key unique (slug)
);

create table public.problem_companies (
  problem_id uuid not null references public.problems (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete cascade,
  primary key (problem_id, company_id)
);

create index problem_companies_company_idx on public.problem_companies (company_id);

-- ---------------------------------------------------------------- study plans
create table public.study_plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  title text not null,
  description text,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint study_plans_slug_key unique (slug)
);

create trigger study_plans_updated_at before update on public.study_plans
  for each row execute function public.set_updated_at();

create table public.study_plan_items (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.study_plans (id) on delete cascade,
  problem_id uuid not null references public.problems (id) on delete cascade,
  section text not null default 'General',
  position integer not null default 0,
  constraint study_plan_items_key unique (plan_id, problem_id)
);

create index study_plan_items_plan_idx on public.study_plan_items (plan_id, section, position);

-- ---------------------------------------------------------------- explore cards
create table public.explore_cards (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  title text not null,
  description text,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint explore_cards_slug_key unique (slug)
);

create trigger explore_cards_updated_at before update on public.explore_cards
  for each row execute function public.set_updated_at();

create table public.explore_card_items (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.explore_cards (id) on delete cascade,
  problem_id uuid not null references public.problems (id) on delete cascade,
  position integer not null default 0,
  constraint explore_card_items_key unique (card_id, problem_id)
);

create index explore_card_items_card_idx on public.explore_card_items (card_id, position);

-- ---------------------------------------------------------------- daily
create table public.daily_challenges (
  id uuid primary key default gen_random_uuid(),
  challenge_date date not null,
  problem_id uuid not null references public.problems (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint daily_challenges_date_key unique (challenge_date)
);

-- ---------------------------------------------------------------- revisions
create table public.problem_revisions (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems (id) on delete cascade,
  revision_type text not null,
  diff jsonb,
  snapshot jsonb,
  author text,
  created_at timestamptz not null default now()
);

create index problem_revisions_problem_idx
  on public.problem_revisions (problem_id, created_at desc);

-- Keep at most 20 revisions per problem: the ceiling the plan calls for, so the
-- table cannot grow without bound. Snapshots are kept every 10th write.
create or replace function public.trim_problem_revisions()
returns trigger
language plpgsql
as $$
begin
  delete from public.problem_revisions
  where id in (
    select id
    from public.problem_revisions
    where problem_id = new.problem_id
    order by created_at desc
    offset 20
  );
  return null;
end;
$$;

create trigger problem_revisions_trim after insert on public.problem_revisions
  for each row execute function public.trim_problem_revisions();

-- ---------------------------------------------------------------- gate runs
create table public.gate_runs (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid references public.problems (id) on delete cascade,
  approach_id uuid references public.approaches (id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'passed', 'failed')),
  gates jsonb not null default '{}'::jsonb,
  model text,
  prompt_hash text,
  created_at timestamptz not null default now()
);

create index gate_runs_problem_idx on public.gate_runs (problem_id, created_at desc);

-- ---------------------------------------------------------------- lock it down
alter table public.problems            enable row level security;
alter table public.approaches          enable row level security;
alter table public.traces              enable row level security;
alter table public.tags                enable row level security;
alter table public.problem_tags        enable row level security;
alter table public.companies           enable row level security;
alter table public.problem_companies   enable row level security;
alter table public.study_plans         enable row level security;
alter table public.study_plan_items    enable row level security;
alter table public.explore_cards       enable row level security;
alter table public.explore_card_items  enable row level security;
alter table public.daily_challenges    enable row level security;
alter table public.problem_revisions   enable row level security;
alter table public.gate_runs           enable row level security;

-- No policies on purpose: nothing anon or authenticated can read or write any of
-- this. The server uses the service_role key, which bypasses RLS.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
