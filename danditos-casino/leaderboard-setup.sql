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
  kind       text        not null default 'mixed' -- which board
);
alter table public.scores add column if not exists kind text not null default 'mixed';
alter table public.scores drop constraint if exists scores_kind_check;
alter table public.scores add constraint scores_kind_check check (kind in ('slots','tables','mixed','extra'));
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


-- High scores: the biggest single payout on each slot, for each coin size and bet. This is what the trophy button shows.
-- What is stored: the game, coin, bet, amount, an optional nickname and the date.
create table if not exists public.highs (
  id         bigint generated always as identity primary key,
  game       text        not null constraint highs_game check (game ~ '^[a-z]{2,12}$'),
  coin       integer     not null constraint highs_coin check (coin in (1,2,5,25,100,1000,10000,100000)), -- cents
  bet        smallint    not null constraint highs_bet check (bet in (10,25,50,75,100)), -- coins
  kind       smallint    not null default 0 constraint highs_kind check (kind in (0,1)),
  amount     bigint      not null, -- cents
  name       text        constraint highs_name check (name is null or (char_length(btrim(name)) between 1 and 16 and name !~ U&'[\0001-\001F\007F-\009F\200B\200E\200F\202A-\202E\2060-\2069\FEFF<>]')),
  created_at timestamptz not null default now(),
  constraint highs_big_coins check (coin <= 100 or kind = 1),
  constraint highs_amount check (amount > coin::bigint * bet and amount <= coin::bigint * bet * 1000000)
);
create index if not exists highs_best on public.highs (game, kind, coin, bet, amount desc);
create index if not exists highs_created on public.highs (created_at);

-- Visitors may read high scores and add one. They can never change or delete one.
alter table public.highs enable row level security;
revoke all on public.highs from anon, authenticated;
grant select on public.highs to anon, authenticated;
grant insert (game, coin, bet, kind, amount, name) on public.highs to anon, authenticated;
drop policy if exists "anyone can read highs" on public.highs;
create policy "anyone can read highs" on public.highs for select to anon, authenticated using (true);
drop policy if exists "anyone can add a high" on public.highs;
create policy "anyone can add a high" on public.highs for insert to anon, authenticated with check (true);

-- Only a payout that beats the current high score is kept. Spam limit: 40 a minute and 3,000 a day across everyone.
create or replace function public.keep_highs() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if exists (select 1 from public.highs h where h.game = new.game and h.kind = new.kind and h.coin = new.coin and h.bet = new.bet and h.amount >= new.amount) then
    return null;
  end if;
  if (select count(*) from public.highs where created_at > now() - interval '1 minute') >= 40
  or (select count(*) from public.highs where created_at > now() - interval '1 day') >= 3000 then
    raise exception 'too many scores right now';
  end if;
  return new;
end $$;
revoke all on function public.keep_highs() from public, anon, authenticated;
drop trigger if exists keep_highs on public.highs;
create trigger keep_highs before insert on public.highs for each row execute function public.keep_highs();
