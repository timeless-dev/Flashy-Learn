-- Flashy · ranked exams have 10 words instead of 25
-- Run in the Supabase SQL editor after 20261224000000_ranked.sql, or with `supabase db push`.
-- Safe to re-run.
--
-- Every 10 learned words now unlock one exam: 10 questions, up to 10 points.
-- 25-word exams that already have points are kept as they are, so nobody loses a score.
-- The ones without points are taken apart, and their words unlock 10-word exams instead.

-- Turn every full group of 10 learned words into an exam, oldest first.
create or replace function public.ranked_unlock(p_user uuid, p_lang text) returns void
language plpgsql set search_path = public, pg_temp as $$
declare
  c_size constant int := 10;   -- the same number as RANKED_SIZE in src/lib/ranked-size.ts
  v_last int;
begin
  -- Two tabs at once must not both create the same exam.
  perform pg_advisory_xact_lock(hashtextextended('ranked:' || p_user || ':' || p_lang, 0));
  select coalesce(max(number), 0) into v_last from public.ranked_sets where user_id = p_user and language_code = p_lang;

  with fresh as (
    select uc.card_id, count(*) over () as total,
           row_number() over (order by uc.last_review nulls last, uc.card_id) - 1 as i
    from public.user_cards uc
    join public.cards c on c.id = uc.card_id and c.language_code = p_lang
    left join public.ranked_words w on w.user_id = p_user and w.card_id = uc.card_id
    where uc.user_id = p_user and uc.state = 2 and w.card_id is null
  ), grouped as (
    select card_id, (v_last + 1 + i / c_size)::int as number from fresh where i < total / c_size * c_size
  ), made as (
    insert into public.ranked_sets (user_id, language_code, number)
    select distinct p_user, p_lang, number from grouped
    returning id, number
  )
  insert into public.ranked_words (user_id, card_id, set_id)
  select p_user, g.card_id, m.id from grouped g join made m using (number);
end;
$$;

-- "Perfect" now means every word of that exam, whatever its size.
create or replace function public.ranked_standings(p_lang text)
returns table (user_id uuid, nickname text, points int, perfect int, tries int, reached timestamptz, place int)
language sql stable set search_path = public, pg_temp as $$
  select s.user_id, p.nickname, sum(s.best)::int,
         count(*) filter (where s.best >= (select count(*) from public.ranked_words w where w.set_id = s.id))::int,
         sum(s.best_tries)::int, max(s.best_at),
         rank() over (order by sum(s.best) desc, sum(s.best_tries))::int
  from public.ranked_sets s join public.ranked_players p on p.user_id = s.user_id
  where s.language_code = p_lang and s.best > 0
  group by s.user_id, p.nickname;
$$;

-- Old exams without points: their words are free again and unlock 10-word exams
-- the next time that person opens the site.
delete from public.ranked_sets s
where s.best = 0 and (select count(*) from public.ranked_words w where w.set_id = s.id) > 10;

-- Shown under the editor when everything above has worked. It reads the rule that is installed now.
select 'Done: every ' || substring(prosrc from 'c_size constant int := (\d+)') || ' learned words now unlock a ranked exam' as result
from pg_proc where oid = 'public.ranked_unlock(uuid, text)'::regprocedure;
