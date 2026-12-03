-- A problem the project already has may not carry a difficulty anywhere: the
-- demo folders hold the number, the title, the link and the examples, not the
-- rating. Null says "not recorded" instead of guessing one.
alter table public.problems alter column difficulty drop not null;
alter table public.problems drop constraint if exists problems_difficulty_check;
alter table public.problems
  add constraint problems_difficulty_check
  check (difficulty is null or difficulty in ('easy', 'medium', 'hard'));
