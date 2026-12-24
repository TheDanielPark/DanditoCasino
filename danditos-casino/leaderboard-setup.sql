-- Dandito's Casino leaderboard. Paste all of this into the Supabase SQL Editor and press Run.
-- It is safe to run more than once: it never deletes scores.

create table if not exists public.scores (
  id         bigint generated always as identity primary key,
  name       text        not null check (char_length(btrim(name)) between 1 and 16),
  buy_in     bigint      not null check (buy_in between 2000 and 100000000000),            -- cents, $20 or more
  cash_out   bigint      not null check (cash_out > buy_in and cash_out <= 1000000000000), -- cents
  spins      integer     not null check (spins between 25 and 10000000),
  gain       numeric     generated always as (round((cash_out - buy_in) * 100.0 / buy_in, 1)) stored, -- percent
  created_at timestamptz not null default now()
);
create index if not exists scores_gain on public.scores (gain desc, created_at);

-- Visitors may read the board and add a score. They can never change or delete one.
alter table public.scores enable row level security;
revoke all on public.scores from anon, authenticated;
grant select on public.scores to anon, authenticated;
grant insert (name, buy_in, cash_out, spins) on public.scores to anon, authenticated;

drop policy if exists "anyone can read scores" on public.scores;
create policy "anyone can read scores" on public.scores for select to anon, authenticated using (true);
drop policy if exists "anyone can add a score" on public.scores;
create policy "anyone can add a score" on public.scores for insert to anon, authenticated with check (true);
