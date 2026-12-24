-- Flashy · ranked exams and leaderboards
-- Run in the Supabase SQL editor after the initial schema, or with `supabase db push`.
-- Safe to re-run: every statement is idempotent and keeps existing scores.
-- Then run 20261224120000_ranked_ten.sql, which changes exams from 25 words to 10.
-- Re-running this file goes back to 25 until that one is run again.
--
-- Every 25 learned words unlock one exam on exactly those words. Exams are built,
-- marked and scored here, so a browser can take part but never write a score.
-- The tables are closed to browser roles; everything goes through five functions:
--   ranked_status · set_ranked_nickname · start_ranked_exam · finish_ranked_exam · leaderboard

-- ─────────────────────────────────────────────────────────────────────────────
-- Tables
-- ─────────────────────────────────────────────────────────────────────────────

-- The public name on the board. Kept apart from profiles.display_name, which is
-- often the first half of an email address. To remove a rude name, edit it here.
create table if not exists public.ranked_players (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  nickname   text not null,
  created_at timestamptz not null default now()
);
create unique index if not exists ranked_players_nickname_idx on public.ranked_players (lower(nickname));

create table if not exists public.ranked_sets (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  language_code text not null references public.languages(code) on delete cascade,
  number        int not null,                     -- 1 = the first 25 learned words
  best          int not null default 0,           -- points: right answers in the best single run
  tries         int not null default 0,           -- finished runs
  best_tries    int not null default 0,           -- runs needed to reach `best` (breaks ties)
  best_at       timestamptz,
  created_at    timestamptz not null default now(),
  unique (user_id, language_code, number)
);
create index if not exists ranked_sets_board_idx on public.ranked_sets (language_code, user_id) where best > 0;

-- The primary key is the "no duplicate words" rule: a word is in one exam only.
create table if not exists public.ranked_words (
  user_id uuid not null references auth.users(id) on delete cascade,
  card_id uuid not null references public.cards(id) on delete cascade,
  set_id  uuid not null references public.ranked_sets(id) on delete cascade,
  primary key (user_id, card_id)
);
create index if not exists ranked_words_set_idx on public.ranked_words (set_id);

create table if not exists public.ranked_attempts (
  id          uuid primary key default gen_random_uuid(),
  set_id      uuid not null references public.ranked_sets(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  questions   jsonb not null,                     -- includes the answers: never send as is
  answers     int[],
  score       int,
  best_before int,
  started_at  timestamptz not null default now(),
  finished_at timestamptz
);
create unique index if not exists ranked_attempts_open_idx on public.ranked_attempts (set_id) where finished_at is null;

-- ─────────────────────────────────────────────────────────────────────────────
-- Inner functions (not callable from the browser)
-- ─────────────────────────────────────────────────────────────────────────────

-- 'to see; to watch (TV)' → {see,watch}. Words sharing a gloss are never offered
-- as wrong answers to each other.
create or replace function public.ranked_glosses(p_meaning text) returns text[]
language sql immutable set search_path = public, pg_temp as $$
  select coalesce(array_agg(distinct g), '{}') from (
    select regexp_replace(btrim(regexp_replace(part, '\s+', ' ', 'g'), ' .!?…'), '^(to be|to|an|a|the) ', '') as g
    from regexp_split_to_table(regexp_replace(lower(p_meaning), '\([^)]*\)', ' ', 'g'), '[,;/]') as part
  ) x where g <> '';
$$;

-- Turn every full group of 25 learned words into an exam, oldest first.
create or replace function public.ranked_unlock(p_user uuid, p_lang text) returns void
language plpgsql set search_path = public, pg_temp as $$
declare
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
    select card_id, (v_last + 1 + i / 25)::int as number from fresh where i < total / 25 * 25
  ), made as (
    insert into public.ranked_sets (user_id, language_code, number)
    select distinct p_user, p_lang, number from grouped
    returning id, number
  )
  insert into public.ranked_words (user_id, card_id, set_id)
  select p_user, g.card_id, m.id from grouped g join made m using (number);
end;
$$;

-- One question per word, with three fair wrong options each.
create or replace function public.ranked_build(p_set uuid, p_lang text, p_listening boolean) returns jsonb
language sql volatile set search_path = public, pg_temp as $$
  with base as materialized (
    select c.id, c.term, c.meaning, c.type, c.romanization, c.audio_path,
           coalesce(c.part_of_speech, '') as pos,
           regexp_replace(coalesce(nullif(c.pronunciation, ''), c.term), '[\[\]\s]', '', 'g') as sound,
           public.ranked_glosses(c.meaning) as glosses
    from public.cards c where c.language_code = p_lang
  ), spelled as materialized (   -- everything a spelling can mean (배: stomach, pear, boat)
    select b.term, array_agg(distinct g) as glosses from base b, unnest(b.glosses) g group by b.term
  ), pool as materialized (
    select b.*, coalesce(s.glosses, '{}') as term_glosses from base b left join spelled s using (term)
  ), picked as materialized (
    select p.*, row_number() over (order by random()) as n
    from public.ranked_words w join pool p on p.id = w.card_id where w.set_id = p_set
  ), asked as (
    select p.*, case when p_listening and p.type <> 'grammar' and p.n % 3 = 0 then 'listening'
                     when p.n % 2 = 0 then 'reverse' else 'meaning' end as kind
    from picked p
  )
  select jsonb_agg(jsonb_build_object(
           'card_id', a.id, 'kind', a.kind, 'term', a.term, 'meaning', a.meaning, 'romanization', a.romanization,
           'pos', a.pos, 'audio_path', a.audio_path, 'options', o.options, 'answer', o.answer) order by a.n)
  from asked a
  cross join lateral (
    select jsonb_agg(m.shown order by m.place) as options, (min(m.place) filter (where m.correct) - 1)::int as answer
    from (
      select x.shown, x.correct, row_number() over (order by random()) as place
      from (
        select case when a.kind = 'reverse' then a.term else a.meaning end as shown, true as correct
        union all
        select d.shown, false from (
          select u.shown from (
            select distinct on (lower(c.shown)) c.shown, c.similar
            from (
              select case when a.kind = 'reverse' then p.term else p.meaning end as shown,
                     (p.type = a.type and p.pos = a.pos) as similar
              from pool p
              where p.id <> a.id and p.term <> a.term
                and not (case when a.kind = 'reverse' then p.term_glosses else p.glosses end) && a.glosses
                and (a.kind <> 'listening' or p.sound <> a.sound)
            ) c
            order by lower(c.shown), random()
          ) u
          order by u.similar desc, random()   -- verbs against verbs, so shape gives nothing away
          limit 3
        ) d
      ) x
    ) m
  ) o;
$$;

create or replace function public.ranked_standings(p_lang text)
returns table (user_id uuid, nickname text, points int, perfect int, tries int, reached timestamptz, place int)
language sql stable set search_path = public, pg_temp as $$
  select s.user_id, p.nickname, sum(s.best)::int, count(*) filter (where s.best >= 25)::int,
         sum(s.best_tries)::int, max(s.best_at),
         rank() over (order by sum(s.best) desc, sum(s.best_tries))::int
  from public.ranked_sets s join public.ranked_players p on p.user_id = s.user_id
  where s.language_code = p_lang and s.best > 0
  group by s.user_id, p.nickname;
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Functions the app calls
-- ─────────────────────────────────────────────────────────────────────────────

-- Unlocks what has been earned, then reports the learner's exams and place.
create or replace function public.ranked_status(p_lang text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'Sign in to take ranked exams.'; end if;
  perform public.ranked_unlock(v_user, p_lang);
  return jsonb_build_object(
    'nickname', (select nickname from public.ranked_players where user_id = v_user),
    'waiting', (select count(*) from public.user_cards uc
                join public.cards c on c.id = uc.card_id and c.language_code = p_lang
                where uc.user_id = v_user and uc.state = 2
                  and not exists (select 1 from public.ranked_words w where w.user_id = v_user and w.card_id = uc.card_id)),
    'points', (select coalesce(sum(best), 0) from public.ranked_sets where user_id = v_user and language_code = p_lang),
    'place', (select place from public.ranked_standings(p_lang) where user_id = v_user),
    'exams', (select coalesce(jsonb_agg(jsonb_build_object(
                'number', s.number, 'best', s.best, 'tries', s.tries,
                'total', (select count(*) from public.ranked_words w where w.set_id = s.id),
                'open', exists (select 1 from public.ranked_attempts a where a.set_id = s.id and a.finished_at is null)
              ) order by s.number desc), '[]'::jsonb)
              from public.ranked_sets s where s.user_id = v_user and s.language_code = p_lang)
  );
end;
$$;

create or replace function public.set_ranked_nickname(p_name text) returns text
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  v_user uuid := auth.uid();
  v_name text := btrim(regexp_replace(normalize(coalesce(p_name, ''), NFKC), '\s+', ' ', 'g'));
begin
  if v_user is null then raise exception 'Sign in to choose a nickname.'; end if;
  if char_length(v_name) not between 2 and 20 then
    raise exception 'Use 2 to 20 characters.';
  end if;
  -- No emails, and no invisible or direction-changing characters that could copy someone's name.
  if v_name ~ '[@[:cntrl:]\u00AD\u115F\u1160\u200B-\u200F\u202A-\u202E\u2060-\u206F\u3164\uFEFF\uFFA0]' then
    raise exception 'You can''t use that character in a nickname.';
  end if;
  insert into public.ranked_players (user_id, nickname) values (v_user, v_name)
  on conflict (user_id) do update set nickname = excluded.nickname;
  return v_name;
exception when unique_violation then
  raise exception 'That nickname is taken.';
end;
$$;

-- Starts an exam, or hands back the unfinished one so leaving doesn't dodge a bad run.
create or replace function public.start_ranked_exam(p_lang text, p_number int, p_listening boolean default true) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  v_user uuid := auth.uid();
  v_set  public.ranked_sets;
  v_try  public.ranked_attempts;
begin
  if v_user is null then raise exception 'Sign in to take ranked exams.'; end if;
  if not exists (select 1 from public.ranked_players where user_id = v_user) then
    raise exception 'Choose a nickname first.';
  end if;
  select * into v_set from public.ranked_sets
  where user_id = v_user and language_code = p_lang and number = p_number for update;
  if v_set.id is null then raise exception 'This exam is not unlocked yet.'; end if;

  select * into v_try from public.ranked_attempts where set_id = v_set.id and finished_at is null;
  if v_try.id is not null and not coalesce(p_listening, true) and v_try.questions @> '[{"kind":"listening"}]' then
    delete from public.ranked_attempts where id = v_try.id;
    v_try := null;
  end if;
  if v_try.id is null then
    insert into public.ranked_attempts (set_id, user_id, questions)
    values (v_set.id, v_user, public.ranked_build(v_set.id, p_lang, coalesce(p_listening, true)))
    returning * into v_try;
  end if;

  return jsonb_build_object(
    'attempt', v_try.id, 'number', v_set.number, 'best', v_set.best, 'tries', v_set.tries,
    'questions', (
      select jsonb_agg(jsonb_build_object(
        'kind', q->>'kind',
        'prompt', case when q->>'kind' = 'reverse' then q->>'meaning' else q->>'term' end,
        'pos', q->>'pos',
        'audio_path', case when q->>'kind' = 'listening' then q->>'audio_path' end,
        'options', q->'options') order by i)
      from jsonb_array_elements(v_try.questions) with ordinality as t(q, i)));
end;
$$;

-- Marks an exam. Sending the same exam again returns the first result.
create or replace function public.finish_ranked_exam(p_attempt uuid, p_answers int[]) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  v_user  uuid := auth.uid();
  v_set   public.ranked_sets;
  v_try   public.ranked_attempts;
  v_total int;
begin
  if v_user is null then raise exception 'Sign in to take ranked exams.'; end if;
  select * into v_try from public.ranked_attempts where id = p_attempt and user_id = v_user for update;
  if v_try.id is null then raise exception 'Exam not found. Start it again.'; end if;
  select * into v_set from public.ranked_sets where id = v_try.set_id for update;
  v_total := jsonb_array_length(v_try.questions);

  if v_try.finished_at is null then
    if coalesce(cardinality(p_answers), 0) <> v_total then raise exception 'Answer every question first.'; end if;
    update public.ranked_attempts a set
      answers = p_answers, finished_at = now(), best_before = v_set.best,
      score = (select count(*) from jsonb_array_elements(a.questions) with ordinality as t(q, i)
               where (q->>'answer')::int = p_answers[i::int])
    where a.id = v_try.id returning * into v_try;
    update public.ranked_sets s set
      tries = s.tries + 1,
      best = greatest(s.best, v_try.score),
      best_tries = case when v_try.score > s.best then s.tries + 1 else s.best_tries end,
      best_at = case when v_try.score > s.best then now() else s.best_at end
    where s.id = v_set.id returning * into v_set;
  end if;

  return jsonb_build_object(
    'number', v_set.number, 'score', v_try.score, 'total', v_total,
    'gained', greatest(0, v_try.score - v_try.best_before),
    'best', v_set.best, 'tries', v_set.tries,
    'points', (select sum(best) from public.ranked_sets where user_id = v_user and language_code = v_set.language_code),
    'place', (select place from public.ranked_standings(v_set.language_code) where user_id = v_user),
    'review', (
      select jsonb_agg(q || jsonb_build_object('chosen', v_try.answers[i::int]) order by i)
      from jsonb_array_elements(v_try.questions) with ordinality as t(q, i)));
end;
$$;

-- The public board for one language: nicknames and scores only.
create or replace function public.leaderboard(p_lang text) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  with s as materialized (
    select st.place, st.reached, st.user_id = auth.uid() as mine,
           jsonb_build_object('place', st.place, 'nickname', st.nickname, 'points', st.points, 'perfect', st.perfect,
                              'tries', st.tries, 'me', coalesce(st.user_id = auth.uid(), false)) as entry
    from public.ranked_standings(p_lang) st
  )
  select jsonb_build_object(
    'players', (select count(*) from s),
    'me', (select entry from s where mine),
    'rows', (select coalesce(jsonb_agg(t.entry order by t.place, t.reached), '[]'::jsonb)
             from (select * from s order by place, reached limit 50) t));
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Access. Supabase grants new tables and functions to browser roles by default,
-- so everything is taken away first and only the five calls are given back.
-- ─────────────────────────────────────────────────────────────────────────────

alter table public.ranked_players  enable row level security;
alter table public.ranked_sets     enable row level security;
alter table public.ranked_words    enable row level security;
alter table public.ranked_attempts enable row level security;

revoke all on public.ranked_players, public.ranked_sets, public.ranked_words, public.ranked_attempts
  from public, anon, authenticated;
grant all on public.ranked_players, public.ranked_sets, public.ranked_words, public.ranked_attempts to service_role;

revoke all on function
  public.ranked_glosses(text), public.ranked_unlock(uuid, text), public.ranked_build(uuid, text, boolean),
  public.ranked_standings(text), public.ranked_status(text), public.set_ranked_nickname(text),
  public.start_ranked_exam(text, int, boolean), public.finish_ranked_exam(uuid, int[]), public.leaderboard(text)
  from public, anon, authenticated;
grant execute on function
  public.ranked_status(text), public.set_ranked_nickname(text),
  public.start_ranked_exam(text, int, boolean), public.finish_ranked_exam(uuid, int[]) to authenticated;
grant execute on function public.leaderboard(text) to anon, authenticated;

-- Let the API see the new functions straight away.
notify pgrst, 'reload schema';
