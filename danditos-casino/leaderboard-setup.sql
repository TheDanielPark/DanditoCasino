-- Dandito's Casino leaderboard: the exact database setup, kept here for reference. It is already live.
-- What is stored: a nickname, buy-in, cash-out, spin count, board and date. No emails, passwords, IP addresses or devices.
-- To rebuild it in a new project, paste all of this into the Supabase SQL Editor and press Run.
-- It is safe to run more than once: it never deletes scores.

create table if not exists public.scores (
  id         bigint generated always as identity primary key,
  name       text        not null check (char_length(btrim(name)) between 1 and 16),
  buy_in     bigint      not null check (buy_in between 50000 and 100000000000000),        -- cents, $500 or more
  cash_out   bigint      not null check (cash_out > buy_in and cash_out <= 1000000000000000), -- cents
  spins      integer     not null check (spins between 25 and 10000000),
  gain       numeric     generated always as (round((cash_out - buy_in) * 100.0 / buy_in, 1)) stored, -- percent
  created_at timestamptz not null default now(),
  kind       text        not null default 'mixed' -- which board: slots, tables or mixed
);
alter table public.scores add column if not exists kind text not null default 'mixed';
alter table public.scores drop constraint if exists scores_kind_check;
alter table public.scores add constraint scores_kind_check check (kind in ('slots','tables','mixed'));
create index if not exists scores_kind_gain on public.scores (kind, gain desc, created_at);
create index if not exists scores_gain on public.scores (gain desc, created_at);

-- Visitors may read the board and add a score. They can never change or delete one.
alter table public.scores enable row level security;
revoke all on public.scores from anon, authenticated;
grant select on public.scores to anon, authenticated;
grant insert (name, buy_in, cash_out, spins, kind) on public.scores to anon, authenticated;

drop policy if exists "anyone can read scores" on public.scores;
create policy "anyone can read scores" on public.scores for select to anon, authenticated using (true);
drop policy if exists "anyone can add a score" on public.scores;
create policy "anyone can add a score" on public.scores for insert to anon, authenticated with check (true);

-- Names: no hidden or text-reversing characters, and no < or >.
alter table public.scores drop constraint if exists scores_name_clean;
alter table public.scores add constraint scores_name_clean check (
  name !~ U&'[\0001-\001F\007F-\009F\200B\200E\200F\202A-\202E\2060-\2069\FEFF<>]');

-- Buy-ins start at $500. Scores from before that rule stay (not valid = don't recheck them).
alter table public.scores drop constraint if exists scores_buy_in_check;
alter table public.scores add constraint scores_buy_in_check check (buy_in between 50000 and 100000000000000) not valid;
alter table public.scores drop constraint if exists scores_check;
alter table public.scores add constraint scores_check check (cash_out > buy_in and cash_out <= 1000000000000000);

-- Spam limit: at most 20 new scores a minute and 500 a day across everyone.
create index if not exists scores_created on public.scores (created_at);
create or replace function public.limit_scores() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if (select count(*) from public.scores where created_at > now() - interval '1 minute') >= 20
  or (select count(*) from public.scores where created_at > now() - interval '1 day') >= 500 then
    raise exception 'too many scores right now';
  end if;
  return new;
end $$;
revoke all on function public.limit_scores() from public, anon, authenticated;
drop trigger if exists limit_scores on public.scores;
create trigger limit_scores before insert on public.scores for each row execute function public.limit_scores();
