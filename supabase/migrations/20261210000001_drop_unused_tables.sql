-- Drop tables that were laid out in the v1 plan but never used by the app.
--
-- Verified 2026-12-10 against the live database: every table below has
-- 0 rows, and no code in src/ or scripts/ reads or writes them (the writers
-- that once existed — the LLM generator's telemetry — were deleted with the
-- pipeline). `problems.acceptance` is deliberately NOT dropped: 33 rows carry
-- values there. `approaches` and `traces` are kept: the trace-seeding pilot
-- publishes 50/50 approach rows into them.
--
-- Apply in the Supabase SQL editor (or supabase db push). DROP ... CASCADE is
-- safe here only because every table is verified empty and unreferenced by
-- application code; re-check counts before applying if time has passed.

drop table if exists public.problem_companies cascade;
drop table if exists public.companies cascade;
drop table if exists public.study_plan_items cascade;
drop table if exists public.study_plans cascade;
drop table if exists public.explore_card_items cascade;
drop table if exists public.explore_cards cascade;
drop table if exists public.daily_challenges cascade;
drop table if exists public.problem_revisions cascade;
drop table if exists public.gen_calls cascade;
drop table if exists public.gen_runs cascade;
drop table if exists public.provider_state cascade;
drop table if exists public.gate_runs cascade;
