-- Flashy · admin panel, visitor numbers and word reports
-- Run in the Supabase SQL editor after the older files, or with `supabase db push`.
-- Safe to re-run. If you ever run an older file again, finish with this one:
-- the older ones bring back views and functions that don't know about hidden words.
-- After this one, run 20261231000000_feedback.sql again: this file closes its admin functions.
--
-- Everything the panel does goes through the admin_* functions below, and each of
-- them first checks that the caller is listed in public.admins. Add yourself with:
--   insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';

-- ─────────────────────────────────────────────────────────────────────────────
-- Tables
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.admins (
  user_id  uuid primary key references auth.users(id) on delete cascade,
  added_at timestamptz not null default now()
);

create table if not exists public.admin_log (
  id       bigint generated always as identity primary key,
  admin_id uuid references auth.users(id) on delete set null,
  at       timestamptz not null default clock_timestamp(),
  action   text not null,                         -- 'word.save', 'user.block' …
  target   text,                                  -- id of what changed
  label    text,                                  -- its name, readable without a lookup
  before   jsonb,
  after    jsonb
);

-- Hidden, not deleted: deleting a word deletes everyone's progress on it. These are
-- separate tables because a column on cards or topics would stop the first migration
-- from being safe to run again. The ids are public, so guests' browsers can skip them.
create table if not exists public.hidden_cards (
  card_id uuid primary key references public.cards(id) on delete cascade
);
create table if not exists public.hidden_topics (
  topic_id uuid primary key references public.topics(id) on delete cascade
);

-- One browser. The id is random and nothing here says whose it is.
create table if not exists public.visitors (
  id         uuid primary key,
  first_seen timestamptz not null default now(),
  last_seen  timestamptz not null default now(),
  internal   boolean not null default false       -- an admin's browser: never counted
);

create table if not exists public.visits (
  id         bigint generated always as identity primary key,
  visitor_id uuid not null references public.visitors(id) on delete cascade,
  started_at timestamptz not null default now(),
  last_at    timestamptz not null default now(),
  pages      int not null default 1,
  country    text,                                -- 'NP'; null = unknown
  device     text,                                -- phone | tablet | computer
  source     text not null default 'direct',      -- site the visitor came from
  languages  text[] not null default '{}'         -- languages opened during the visit
);
create index if not exists visitors_first_seen_idx on public.visitors (first_seen);
create index if not exists visits_started_idx on public.visits (started_at);
create index if not exists visits_visitor_idx on public.visits (visitor_id, started_at);

create table if not exists public.word_reports (
  id          bigint generated always as identity primary key,
  card_id     uuid not null references public.cards(id) on delete cascade,
  user_id     uuid references auth.users(id) on delete set null,   -- null = a guest
  reason      text not null check (reason in ('meaning','reading','example','other')),
  note        text check (char_length(note) <= 500),
  status      text not null default 'open' check (status in ('open','fixed','dismissed')),
  created_at  timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references auth.users(id) on delete set null
);
create index if not exists word_reports_card_idx on public.word_reports (status, card_id);
create index if not exists word_reports_guest_idx on public.word_reports (created_at) where user_id is null;

-- Set when an admin renames somebody, so they can't change it straight back.
alter table public.ranked_players add column if not exists locked boolean not null default false;

-- ─────────────────────────────────────────────────────────────────────────────
-- Hidden words: the same views and functions as before, without them
-- ─────────────────────────────────────────────────────────────────────────────

create or replace view public.card_view with (security_invoker = on) as
select
  c.id, c.language_code, c.key, c.type, c.term, c.romanization, c.pronunciation, c.ipa,
  c.meaning, c.part_of_speech, c.example, c.example_romanization, c.example_translation,
  c.mnemonic, c.notes, c.image_path, c.audio_path, c.frequency,
  l.slug as level_slug,
  l.sort_order as level_order,
  coalesce(
    -- A filter, not a "where": as a join, Postgres reads every topic for every word.
    (select array_agg(t.slug order by t.sort_order)
              filter (where not exists (select 1 from public.hidden_topics h where h.topic_id = t.id))
       from public.card_topics ct join public.topics t on t.id = ct.topic_id
      where ct.card_id = c.id),
    '{}'::text[]
  ) as topic_slugs
from public.cards c
left join public.levels l on l.id = c.level_id
where not exists (select 1 from public.hidden_cards h where h.card_id = c.id);

create or replace view public.topic_view with (security_invoker = on) as
select t.*, (select count(*) from public.card_topics ct
              where ct.topic_id = t.id
                and not exists (select 1 from public.hidden_cards h where h.card_id = ct.card_id))::int as card_count
from public.topics t
where not exists (select 1 from public.hidden_topics h where h.topic_id = t.id);

create or replace view public.level_view with (security_invoker = on) as
select l.*, e.slug as exam_slug,
       (select count(*) from public.cards c
         where c.level_id = l.id
           and not exists (select 1 from public.hidden_cards h where h.card_id = c.id))::int as card_count
from public.levels l
left join public.exams e on e.id = l.exam_id;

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
      and not exists (select 1 from public.hidden_cards h where h.card_id = uc.card_id)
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

-- One question per word, with three fair wrong options each. An exam keeps its own
-- words even when one is hidden later, but a hidden word is never a wrong option.
create or replace function public.ranked_build(p_set uuid, p_lang text, p_listening boolean) returns jsonb
language sql volatile set search_path = public, pg_temp as $$
  with base as materialized (
    select c.id, c.term, c.meaning, c.type, c.romanization, c.audio_path,
           coalesce(c.part_of_speech, '') as pos,
           regexp_replace(coalesce(nullif(c.pronunciation, ''), c.term), '[\[\]\s]', '', 'g') as sound,
           public.ranked_glosses(c.meaning) as glosses,
           exists (select 1 from public.hidden_cards h where h.card_id = c.id) as hidden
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
              where p.id <> a.id and p.term <> a.term and not p.hidden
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
                  and not exists (select 1 from public.hidden_cards h where h.card_id = uc.card_id)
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

-- The board, without blocked accounts.
create or replace function public.ranked_standings(p_lang text)
returns table (user_id uuid, nickname text, points int, perfect int, tries int, reached timestamptz, place int)
language sql stable set search_path = public, pg_temp as $$
  select s.user_id, p.nickname, sum(s.best)::int,
         count(*) filter (where s.best >= (select count(*) from public.ranked_words w where w.set_id = s.id))::int,
         sum(s.best_tries)::int, max(s.best_at),
         rank() over (order by sum(s.best) desc, sum(s.best_tries))::int
  from public.ranked_sets s join public.ranked_players p on p.user_id = s.user_id
  where s.language_code = p_lang and s.best > 0
    and not exists (select 1 from auth.users u where u.id = s.user_id and u.banned_until > now())
  group by s.user_id, p.nickname;
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Who is an admin
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- The first line of every admin function.
create or replace function public.admin_check() returns void
language plpgsql stable set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then raise exception 'Not allowed.' using errcode = '42501'; end if;
end;
$$;

create or replace function public.admin_note(p_action text, p_target text, p_label text, p_before jsonb, p_after jsonb) returns void
language sql volatile set search_path = public, pg_temp as $$
  insert into public.admin_log (admin_id, action, target, label, before, after)
  values (auth.uid(), p_action, p_target, p_label, p_before, p_after);
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Words
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.admin_words(
  p_lang text, p_search text default null, p_topic text default null, p_level text default null,
  p_hidden boolean default null, p_limit int default 50, p_offset int default 0
) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  v_find text := lower(btrim(coalesce(p_search, '')));
begin
  perform public.admin_check();
  return (
    with found as materialized (
      select c.id, c.term, c.romanization, c.pronunciation, c.meaning, c.type, c.key, c.frequency,
             l.slug as level_slug, l.sort_order as level_order, h.card_id is not null as hidden
      from public.cards c
      left join public.levels l on l.id = c.level_id
      left join public.hidden_cards h on h.card_id = c.id
      where c.language_code = p_lang
        and (v_find = '' or strpos(lower(concat_ws(e'\n', c.term, c.meaning, c.romanization, c.pronunciation)), v_find) > 0)
        and (p_topic is null or exists (select 1 from public.card_topics ct join public.topics t on t.id = ct.topic_id
                                        where ct.card_id = c.id and t.slug = p_topic))
        and (p_level is null or l.slug = p_level)
        and (p_hidden is null or (h.card_id is not null) = p_hidden)
    ), page as (
      select * from found order by level_order nulls last, frequency nulls last, key
      limit greatest(1, least(coalesce(p_limit, 50), 200)) offset greatest(0, coalesce(p_offset, 0))
    )
    select jsonb_build_object(
      'total', (select count(*) from found),
      'rows', (select coalesce(jsonb_agg(jsonb_build_object(
                  'id', id, 'term', term, 'romanization', romanization, 'pronunciation', pronunciation,
                  'meaning', meaning, 'type', type, 'level_slug', level_slug, 'hidden', hidden)
                order by level_order nulls last, frequency nulls last, key), '[]'::jsonb) from page))
  );
end;
$$;

create or replace function public.admin_word_json(p_id uuid) returns jsonb
language sql stable set search_path = public, pg_temp as $$
  select to_jsonb(c) - 'level_id' - 'created_at' || jsonb_build_object(
    'level_slug', (select slug from public.levels where id = c.level_id),
    'topic_slugs', (select coalesce(jsonb_agg(t.slug order by t.sort_order, t.slug), '[]'::jsonb)
                    from public.card_topics ct join public.topics t on t.id = ct.topic_id where ct.card_id = c.id),
    'hidden', exists (select 1 from public.hidden_cards h where h.card_id = c.id))
  from public.cards c where c.id = p_id;
$$;

create or replace function public.admin_word(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform public.admin_check();
  return public.admin_word_json(p_id);
end;
$$;

-- Words of the same language spelled the same way, to warn before adding a double.
create or replace function public.admin_same_term(p_lang text, p_term text, p_except uuid default null) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform public.admin_check();
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'meaning', meaning) order by key), '[]'::jsonb)
          from public.cards
          where language_code = p_lang and lower(term) = lower(btrim(p_term)) and id is distinct from p_except);
end;
$$;

-- Adds a word (p_id null) or changes one. p_seen is the updated_at the form was
-- opened with: if somebody saved in between, nothing is overwritten.
create or replace function public.admin_save_word(p_id uuid, p_word jsonb, p_seen timestamptz default null) returns uuid
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  v_id     uuid := p_id;
  v_old    public.cards;
  v_before jsonb;
  v_lang   text := p_word->>'language_code';
  v_term   text := nullif(btrim(p_word->>'term'), '');
  v_mean   text := nullif(btrim(p_word->>'meaning'), '');
  v_type   text := coalesce(nullif(p_word->>'type', ''), 'word');
  v_level  text := nullif(p_word->>'level_slug', '');
  v_topics text[] := array(select jsonb_array_elements_text(coalesce(nullif(p_word->'topic_slugs', 'null'::jsonb), '[]'::jsonb)));
  v_level_id uuid;
begin
  perform public.admin_check();
  if p_id is not null then
    select * into v_old from public.cards where id = p_id for update;
    if v_old.id is null then raise exception 'This word no longer exists.'; end if;
    if p_seen is distinct from v_old.updated_at then raise exception 'This word changed since you opened it.'; end if;
    v_lang := v_old.language_code;
    v_before := public.admin_word_json(p_id);
  end if;

  if not exists (select 1 from public.languages where code = v_lang) then raise exception 'Choose a language.'; end if;
  if v_term is null or v_mean is null then raise exception 'Fill in the word and a meaning.'; end if;
  if v_type not in ('word','phrase','grammar') then raise exception 'Choose word, phrase or grammar.'; end if;
  if v_level is not null then
    select id into v_level_id from public.levels where language_code = v_lang and slug = v_level;
    if v_level_id is null then raise exception 'That level doesn''t exist in this language.'; end if;
  end if;
  if exists (select 1 from unnest(v_topics) s where not exists (select 1 from public.topics where language_code = v_lang and slug = s)) then
    raise exception 'That category doesn''t exist in this language.';
  end if;

  if v_id is null then
    insert into public.cards (language_code, key, term, meaning)
    values (v_lang, 'panel-' || left(md5(gen_random_uuid()::text), 8), v_term, v_mean) returning id into v_id;
  end if;
  update public.cards set
    type = v_type, term = v_term, meaning = v_mean, level_id = v_level_id,
    romanization         = nullif(btrim(p_word->>'romanization'), ''),
    pronunciation        = nullif(btrim(p_word->>'pronunciation'), ''),
    ipa                  = nullif(btrim(p_word->>'ipa'), ''),
    part_of_speech       = nullif(btrim(p_word->>'part_of_speech'), ''),
    example              = nullif(btrim(p_word->>'example'), ''),
    example_romanization = nullif(btrim(p_word->>'example_romanization'), ''),
    example_translation  = nullif(btrim(p_word->>'example_translation'), ''),
    mnemonic             = nullif(btrim(p_word->>'mnemonic'), ''),
    notes                = nullif(btrim(p_word->>'notes'), ''),
    updated_at           = clock_timestamp()
  where id = v_id;

  delete from public.card_topics where card_id = v_id;
  insert into public.card_topics (card_id, topic_id)
  select v_id, t.id from public.topics t where t.language_code = v_lang and t.slug = any(v_topics);

  -- Learners' rows carry copies for their progress charts.
  update public.user_cards uc set
    level_slug = v_level,
    topic_slugs = array(select t.slug from public.card_topics ct join public.topics t on t.id = ct.topic_id
                        where ct.card_id = v_id order by t.sort_order, t.slug)
  where uc.card_id = v_id;

  perform public.admin_note(case when p_id is null then 'word.add' else 'word.save' end, v_id::text, v_term, v_before, public.admin_word_json(v_id));
  return v_id;
end;
$$;

create or replace function public.admin_set_word_hidden(p_id uuid, p_hidden boolean) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  v_term text;
begin
  perform public.admin_check();
  select term into v_term from public.cards where id = p_id for update;
  if v_term is null then raise exception 'This word no longer exists.'; end if;
  if p_hidden then
    insert into public.hidden_cards (card_id) values (p_id) on conflict do nothing;
  else
    delete from public.hidden_cards where card_id = p_id;
  end if;
  if found then
    perform public.admin_note(case when p_hidden then 'word.hide' else 'word.show' end, p_id::text, v_term,
                              jsonb_build_object('hidden', not p_hidden), jsonb_build_object('hidden', p_hidden));
  end if;
end;
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Categories (topics) and levels
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.admin_topics(p_lang text) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform public.admin_check();
  return jsonb_build_object(
    'topics', (select coalesce(jsonb_agg(jsonb_build_object(
                  'id', t.id, 'slug', t.slug, 'name', t.name, 'native_name', t.native_name, 'description', t.description,
                  'icon', t.icon, 'color', t.color,
                  'hidden', exists (select 1 from public.hidden_topics h where h.topic_id = t.id),
                  'words', (select count(*) from public.card_topics ct where ct.topic_id = t.id))
                order by t.sort_order, t.slug), '[]'::jsonb)
               from public.topics t where t.language_code = p_lang),
    'levels', (select coalesce(jsonb_agg(jsonb_build_object(
                  'id', l.id, 'slug', l.slug, 'name', l.name, 'description', l.description,
                  'words', (select count(*) from public.cards c where c.level_id = l.id))
                order by l.sort_order, l.slug), '[]'::jsonb)
               from public.levels l where l.language_code = p_lang));
end;
$$;

-- Adds a topic (p_id null) or changes one. The slug is made once, from the first
-- name, and never changes, because it is part of the page's address.
create or replace function public.admin_save_topic(p_id uuid, p_lang text, p_topic jsonb) returns uuid
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  v_id     uuid := p_id;
  v_before jsonb;
  v_name   text := nullif(btrim(p_topic->>'name'), '');
  v_base   text;
  v_slug   text;
  v_n      int := 1;
begin
  perform public.admin_check();
  if v_name is null then raise exception 'Give the category a name.'; end if;
  if p_id is null then
    if not exists (select 1 from public.languages where code = p_lang) then raise exception 'Choose a language.'; end if;
    perform pg_advisory_xact_lock(hashtextextended('topics:' || p_lang, 0));
    v_base := regexp_replace(normalize(lower(v_name), NFKD), '[\u0300-\u036f]', '', 'g');
    v_base := coalesce(nullif(btrim(regexp_replace(v_base, '[^a-z0-9]+', '-', 'g'), '-'), ''), 'topic');
    v_slug := v_base;
    while exists (select 1 from public.topics where language_code = p_lang and slug = v_slug) loop
      v_n := v_n + 1;
      v_slug := v_base || '-' || v_n;
    end loop;
    insert into public.topics (language_code, slug, name, sort_order)
    values (p_lang, v_slug, v_name, (select coalesce(max(sort_order), 0) + 1 from public.topics where language_code = p_lang))
    returning id into v_id;
  else
    select to_jsonb(t) into v_before from public.topics t where id = p_id for update;
    if v_before is null then raise exception 'This category no longer exists.'; end if;
    -- `before` is what the form was opened with.
    if jsonb_typeof(p_topic->'before') = 'object' and exists (
      select 1 from unnest(array['name','native_name','description','icon','color']) k
      where coalesce(p_topic->'before'->>k, '') <> coalesce(v_before->>k, '')) then
      raise exception 'This category changed since you opened it. Close this window and open it again to see the newer version.';
    end if;
  end if;
  update public.topics set
    name = v_name,
    native_name = nullif(btrim(p_topic->>'native_name'), ''),
    description = nullif(btrim(p_topic->>'description'), ''),
    icon        = nullif(btrim(p_topic->>'icon'), ''),
    color       = nullif(btrim(p_topic->>'color'), '')
  where id = v_id;
  perform public.admin_note(case when p_id is null then 'topic.add' else 'topic.save' end, v_id::text, v_name, v_before,
                            (select to_jsonb(t) from public.topics t where id = v_id));
  return v_id;
end;
$$;

create or replace function public.admin_set_topic_hidden(p_id uuid, p_hidden boolean) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  v_name text;
begin
  perform public.admin_check();
  select name into v_name from public.topics where id = p_id for update;
  if v_name is null then raise exception 'This category no longer exists.'; end if;
  if p_hidden then
    insert into public.hidden_topics (topic_id) values (p_id) on conflict do nothing;
  else
    delete from public.hidden_topics where topic_id = p_id;
  end if;
  if found then
    perform public.admin_note(case when p_hidden then 'topic.hide' else 'topic.show' end, p_id::text, v_name,
                              jsonb_build_object('hidden', not p_hidden), jsonb_build_object('hidden', p_hidden));
  end if;
end;
$$;

-- p_ids is every topic of the language, in the new order.
create or replace function public.admin_order_topics(p_lang text, p_ids uuid[]) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  v_now uuid[];
begin
  perform public.admin_check();
  perform pg_advisory_xact_lock(hashtextextended('topics:' || p_lang, 0));
  select array_agg(id order by sort_order, slug) into v_now from public.topics where language_code = p_lang;
  if (select array_agg(i order by i) from unnest(p_ids) i) is distinct from (select array_agg(i order by i) from unnest(v_now) i) then
    raise exception 'The categories changed since you opened this page.';
  end if;
  if v_now = p_ids then return; end if;
  update public.topics t set sort_order = o.place from unnest(p_ids) with ordinality as o(id, place) where t.id = o.id;
  perform public.admin_note('topic.order', p_lang, p_lang, to_jsonb(v_now), to_jsonb(p_ids));
end;
$$;

create or replace function public.admin_save_level(p_id uuid, p_name text, p_description text) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  v_old  public.levels;
  v_name text := nullif(btrim(p_name), '');
begin
  perform public.admin_check();
  if v_name is null then raise exception 'Give the level a name.'; end if;
  select * into v_old from public.levels where id = p_id for update;
  if v_old.id is null then raise exception 'This level no longer exists.'; end if;
  update public.levels set name = v_name, description = nullif(btrim(p_description), '') where id = p_id;
  perform public.admin_note('level.save', p_id::text, v_name,
    jsonb_build_object('name', v_old.name, 'description', v_old.description),
    jsonb_build_object('name', v_name, 'description', nullif(btrim(p_description), '')));
end;
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Visits. What each figure means is written down in
-- docs/superpowers/specs/2026-12-26-admin-panel-design.md. Days are UTC.
-- ─────────────────────────────────────────────────────────────────────────────

-- Called by /api/visit for each page opened.
create or replace function public.record_visit(
  p_visitor uuid, p_lang text default null, p_country text default null, p_device text default null, p_source text default null
) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  v_lang  text[] := array(select code from public.languages where code = p_lang);
  v_visit bigint;
begin
  if p_visitor is null then return; end if;
  -- Anybody can send made-up ids, so a day takes only so many: the database must not fill up.
  if not exists (select 1 from public.visitors where id = p_visitor)
     and (select count(*) from public.visitors
          where first_seen >= date_trunc('day', now() at time zone 'UTC') at time zone 'UTC') >= 10000 then
    return;
  end if;
  -- Two tabs at once must not open two visits.
  perform pg_advisory_xact_lock(hashtextextended('visit:' || p_visitor, 0));
  insert into public.visitors as v (id, internal) values (p_visitor, public.is_admin())
  on conflict (id) do update set last_seen = now(), internal = v.internal or excluded.internal;
  if (select internal from public.visitors where id = p_visitor) then return; end if;

  select id into v_visit from public.visits
  where visitor_id = p_visitor and last_at >= now() - interval '30 minutes' order by started_at desc limit 1;
  if v_visit is null then
    insert into public.visits (visitor_id, country, device, source, languages) values (
      p_visitor,
      case when upper(p_country) ~ '^[A-Z]{2}$' then upper(p_country) end,
      case when p_device in ('phone','tablet','computer') then p_device end,
      coalesce(nullif(left(btrim(p_source), 100), ''), 'direct'),
      v_lang);
  else
    update public.visits set last_at = now(), pages = pages + 1,
      languages = case when languages @> v_lang then languages else languages || v_lang end
    where id = v_visit;
  end if;
end;
$$;

-- The figures both pages share, for visits that started from p_from up to p_to.
create or replace function public.audience_totals(p_from timestamptz, p_to timestamptz) returns jsonb
language sql stable set search_path = public, pg_temp as $$
  with v as materialized (
    select x.visitor_id, x.pages, r.first_seen
    from public.visits x join public.visitors r on r.id = x.visitor_id and not r.internal
    where x.started_at >= p_from and x.started_at < p_to
  ), people as (
    select visitor_id, min(first_seen) >= p_from as is_new,
           (select count(distinct (e.started_at at time zone 'UTC')::date) > 1 from public.visits e
            where e.visitor_id = v.visitor_id and e.started_at < p_to) as came_back
    from v group by visitor_id
  )
  select jsonb_build_object(
    'visitors', (select count(*) from people),
    'new', (select count(*) from people where is_new),
    'returning', (select count(*) from people where came_back),
    'visits', (select count(*) from v),
    'pages', (select coalesce(sum(pages), 0) from v));
$$;

create or replace function public.admin_audience(p_month date, p_now timestamptz default now()) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  v_month date := date_trunc('month', p_month)::date;
  v_from  timestamptz := v_month::timestamp at time zone 'UTC';
  v_to    timestamptz := least((v_month + interval '1 month') at time zone 'UTC', p_now);
  v_last  date := ((v_to - interval '1 microsecond') at time zone 'UTC')::date;   -- last day of the period
begin
  perform public.admin_check();
  return public.audience_totals(v_from, v_to) || (
    with v as materialized (
      select x.*, (x.started_at at time zone 'UTC')::date as day
      from public.visits x join public.visitors r on r.id = x.visitor_id and not r.internal
      where x.started_at >= v_from and x.started_at < v_to
    ), days as (
      select d::date as day, (select count(distinct visitor_id) from v where v.day = d::date) as visitors
      from generate_series(v_month, v_last, interval '1 day') d
    ), weeks as (
      select min(day) as week, max(day) as until from days group by date_trunc('week', day)
    ), named as (
      select 'countries' as part, coalesce(country, 'unknown') as name, visitor_id from v
      union all select 'devices', coalesce(device, 'unknown'), visitor_id from v
      union all select 'sources', source, visitor_id from v
      union all select 'languages', unnest(languages), visitor_id from v
    ), counted as (
      select part, name, count(distinct visitor_id) as visitors from named group by part, name
    ), parts as (
      select part, jsonb_agg(jsonb_build_object('name', name, 'visitors', visitors) order by visitors desc, name) as list
      from counted group by part
    ), firsts as (
      select r.id, (r.first_seen at time zone 'UTC')::date as day,
             (select max((e.started_at at time zone 'UTC')::date) from public.visits e where e.visitor_id = r.id and e.started_at < v_to) as latest
      from public.visitors r where not r.internal and r.first_seen < v_to
    )
    select jsonb_build_object(
      'days', (select coalesce(jsonb_agg(jsonb_build_object('day', day, 'visitors', visitors) order by day), '[]'::jsonb) from days),
      'weeks', (select coalesce(jsonb_agg(jsonb_build_object('week', week, 'to', until, 'visitors',
                  (select count(distinct visitor_id) from v where v.day between week and until)) order by week), '[]'::jsonb) from weeks),
      'back', (select jsonb_object_agg('d' || n, jsonb_build_object(
                  'of', (select count(*) from firsts where day + n <= v_last),
                  'came', (select count(*) from firsts where day + n <= v_last and latest >= day + n)))
               from unnest(array[1, 7, 30]) n),
      'countries', coalesce((select list from parts where part = 'countries'), '[]'::jsonb),
      'devices',   coalesce((select list from parts where part = 'devices'), '[]'::jsonb),
      'languages', coalesce((select list from parts where part = 'languages'), '[]'::jsonb),
      'sources',   coalesce((select list from parts where part = 'sources'), '[]'::jsonb),
      -- Study is saved by the learner's own local day. Days copied from a guest's
      -- browser, from before the account existed, would inflate old months.
      'learners', (select jsonb_agg(jsonb_build_object('month', m::date, 'count', (
                      select count(distinct a.user_id) from public.daily_activity a join auth.users u on u.id = a.user_id
                      where a.day >= m::date and a.day < (m + interval '1 month')::date
                        and a.reviews + a.new_cards + a.quiz_answers > 0
                        and a.day >= (u.created_at at time zone 'UTC')::date
                        and not exists (select 1 from public.admins x where x.user_id = a.user_id))) order by m)
                   from generate_series(v_month - interval '11 months', v_month::timestamp, interval '1 month') m),
      'since', (select min((first_seen at time zone 'UTC')::date) from public.visitors where not internal))
  );
end;
$$;

-- This month so far against the same number of days last month.
create or replace function public.admin_overview(p_now timestamptz default now()) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  v_utc   timestamp := p_now at time zone 'UTC';
  v_month timestamp := date_trunc('month', v_utc);
  v_prev  timestamp := v_month - interval '1 month';
  v_until timestamp := least(v_prev + make_interval(days => extract(day from v_utc)::int), v_month);
  v_now   jsonb;
  v_before jsonb;
begin
  perform public.admin_check();
  v_now := public.audience_totals(v_month at time zone 'UTC', p_now) || jsonb_build_object('signups',
    (select count(*) from auth.users u where u.created_at >= v_month at time zone 'UTC' and u.created_at < p_now
      and not exists (select 1 from public.admins a where a.user_id = u.id)));
  v_before := public.audience_totals(v_prev at time zone 'UTC', v_until at time zone 'UTC') || jsonb_build_object('signups',
    (select count(*) from auth.users u where u.created_at >= v_prev at time zone 'UTC' and u.created_at < v_until at time zone 'UTC'
      and not exists (select 1 from public.admins a where a.user_id = u.id)));
  return jsonb_build_object(
    'now', v_now, 'before', v_before,
    'since', (select min((first_seen at time zone 'UTC')::date) from public.visitors where not internal),
    'open_reports', (select count(*) from public.word_reports where status = 'open'),
    'log', (select coalesce(jsonb_agg(jsonb_build_object(
               'id', l.id, 'at', l.at, 'admin', (select email from auth.users where id = l.admin_id),
               'action', l.action, 'label', l.label, 'before', l.before, 'after', l.after) order by l.id desc), '[]'::jsonb)
            from (select * from public.admin_log order by id desc limit 20) l));
end;
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Reports from learners
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.report_word(p_card uuid, p_reason text, p_note text default null) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  v_user uuid := auth.uid();
  v_note text := nullif(btrim(p_note), '');
begin
  if not exists (select 1 from public.cards c where c.id = p_card
                 and not exists (select 1 from public.hidden_cards h where h.card_id = c.id)) then
    raise exception 'This word isn''t on the site any more.';
  end if;
  if coalesce(p_reason, '') not in ('meaning','reading','example','other') then raise exception 'Choose a reason.'; end if;
  if char_length(v_note) > 500 then raise exception 'Use at most 500 characters.'; end if;

  perform pg_advisory_xact_lock(hashtextextended('word_reports', 0));   -- the limits below have to hold
  if v_user is not null and exists (select 1 from public.word_reports where card_id = p_card and user_id = v_user and status = 'open') then
    raise exception 'You already reported this word. Thank you!';
  end if;
  if (select count(*) from public.word_reports where card_id = p_card and status = 'open') >= 10 then
    raise exception 'This word is already on our list. Thank you!';
  end if;
  if v_user is null and (select count(*) from public.word_reports where user_id is null
                         and created_at >= date_trunc('day', now() at time zone 'UTC') at time zone 'UTC') >= 200 then
    raise exception 'We got a lot of reports today. Please try again tomorrow.';
  end if;
  if v_user is not null and (select count(*) from public.word_reports where user_id = v_user
                             and created_at >= date_trunc('day', now() at time zone 'UTC') at time zone 'UTC') >= 50 then
    raise exception 'That''s a lot of reports for one day. Please try again tomorrow.';
  end if;
  insert into public.word_reports (card_id, user_id, reason, note) values (p_card, v_user, p_reason, v_note);
end;
$$;

create or replace function public.admin_reports(p_status text default 'open') returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform public.admin_check();
  return (
    select coalesce(jsonb_agg(w.entry order by w.n desc, w.latest desc), '[]'::jsonb) from (
      select count(*) as n, max(r.created_at) as latest, jsonb_build_object(
        'card_id', c.id, 'language_code', c.language_code, 'term', c.term, 'meaning', c.meaning,
        'hidden', exists (select 1 from public.hidden_cards h where h.card_id = c.id), 'count', count(*),
        'reports', jsonb_agg(jsonb_build_object('reason', r.reason, 'note', r.note, 'created_at', r.created_at) order by r.created_at desc)) as entry
      from public.word_reports r join public.cards c on c.id = r.card_id
      where r.status = p_status
      group by c.id
      order by count(*) desc, max(r.created_at) desc limit 200
    ) w
  );
end;
$$;

-- Settles every open report of a word.
create or replace function public.admin_resolve_reports(p_card uuid, p_status text) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  v_n int;
begin
  perform public.admin_check();
  if coalesce(p_status, '') not in ('fixed','dismissed') then raise exception 'Mark reports as fixed or dismissed.'; end if;
  update public.word_reports set status = p_status, resolved_at = now(), resolved_by = auth.uid()
  where card_id = p_card and status = 'open';
  get diagnostics v_n = row_count;
  if v_n > 0 then
    perform public.admin_note('reports.' || p_status, p_card::text, (select term from public.cards where id = p_card),
                              jsonb_build_object('open', v_n), jsonb_build_object('status', p_status));
  end if;
end;
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Users
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.admin_users(p_search text default null, p_limit int default 50, p_offset int default 0) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  v_find text := lower(btrim(coalesce(p_search, '')));
begin
  perform public.admin_check();
  return (
    with found as materialized (
      select u.id, u.email, u.created_at, u.last_sign_in_at, u.banned_until, p.nickname, p.locked
      from auth.users u left join public.ranked_players p on p.user_id = u.id
      where v_find = '' or strpos(lower(concat_ws(e'\n', u.email, p.nickname)), v_find) > 0
    ), page as (
      select * from found order by created_at desc, id
      limit greatest(1, least(coalesce(p_limit, 50), 200)) offset greatest(0, coalesce(p_offset, 0))
    )
    select jsonb_build_object(
      'total', (select count(*) from found),
      'rows', (select coalesce(jsonb_agg(jsonb_build_object(
          'id', x.id, 'email', x.email, 'joined', x.created_at, 'last_active', greatest(x.last_sign_in_at, s.latest),
          'languages', s.languages, 'words', s.words, 'nickname', x.nickname, 'locked', coalesce(x.locked, false),
          'blocked', coalesce(x.banned_until > now(), false),
          'admin', exists (select 1 from public.admins a where a.user_id = x.id)) order by x.created_at desc, x.id), '[]'::jsonb)
        from page x cross join lateral (
          select max(uc.last_review) as latest, coalesce(array_agg(distinct uc.language_code), '{}') as languages,
                 count(*) filter (where uc.state = 2) as words
          from public.user_cards uc where uc.user_id = x.id
        ) s))
  );
end;
$$;

-- Blocking ends the account's sessions and stops new ones. A page that is already
-- open keeps its pass until it runs out, which takes up to an hour.
create or replace function public.admin_set_blocked(p_user uuid, p_blocked boolean) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  v_email text;
  v_was   boolean;
begin
  perform public.admin_check();
  select coalesce(email, id::text), coalesce(banned_until > now(), false) into v_email, v_was from auth.users where id = p_user for update;
  if v_email is null then raise exception 'This account no longer exists.'; end if;
  if p_blocked and exists (select 1 from public.admins where user_id = p_user) then raise exception 'An admin can''t be blocked.'; end if;
  if v_was = p_blocked then return; end if;
  -- A real date, because the sign-in service may not read "infinity".
  update auth.users set banned_until = case when p_blocked then now() + interval '100 years' end where id = p_user;
  if p_blocked then delete from auth.sessions where user_id = p_user; end if;
  perform public.admin_note(case when p_blocked then 'user.block' else 'user.unblock' end, p_user::text, v_email,
                            jsonb_build_object('blocked', v_was), jsonb_build_object('blocked', p_blocked));
end;
$$;

-- The rules for a nickname. Returns it tidied up, or says what is wrong.
create or replace function public.clean_nickname(p_name text) returns text
language plpgsql immutable set search_path = public, pg_temp as $$
declare
  v_name text := btrim(regexp_replace(normalize(coalesce(p_name, ''), NFKC), '\s+', ' ', 'g'));
begin
  if char_length(v_name) not between 2 and 20 then
    raise exception 'Use 2 to 20 characters.';
  end if;
  -- No emails, and no invisible or direction-changing characters that could copy someone's name.
  if v_name ~ '[@[:cntrl:]\u00AD\u115F\u1160\u200B-\u200F\u202A-\u202E\u2060-\u206F\u3164\uFEFF\uFFA0]' then
    raise exception 'You can''t use that character in a nickname.';
  end if;
  return v_name;
end;
$$;

create or replace function public.set_ranked_nickname(p_name text) returns text
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  v_user uuid := auth.uid();
  v_name text;
begin
  if v_user is null then raise exception 'Sign in to choose a nickname.'; end if;
  v_name := public.clean_nickname(p_name);
  insert into public.ranked_players as p (user_id, nickname) values (v_user, v_name)
  on conflict (user_id) do update set nickname = excluded.nickname where not p.locked;
  if not found then raise exception 'Your nickname was changed by a moderator and can''t be edited.'; end if;
  return v_name;
exception when unique_violation then
  raise exception 'That nickname is taken.';
end;
$$;

create or replace function public.admin_rename_player(p_user uuid, p_name text) returns text
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  v_old  text;
  v_name text;
begin
  perform public.admin_check();
  select nickname into v_old from public.ranked_players where user_id = p_user for update;
  if v_old is null then raise exception 'This account has no nickname yet.'; end if;
  v_name := public.clean_nickname(p_name);
  update public.ranked_players set nickname = v_name, locked = true where user_id = p_user;
  perform public.admin_note('user.rename', p_user::text, v_name, jsonb_build_object('nickname', v_old), jsonb_build_object('nickname', v_name));
  return v_name;
exception when unique_violation then
  raise exception 'That nickname is taken.';
end;
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Access. Supabase grants new tables and functions to browser roles by default,
-- so everything is taken away first and given back by name.
-- ─────────────────────────────────────────────────────────────────────────────

do $$
declare
  t text;
  f regprocedure;
begin
  foreach t in array array['admins','admin_log','hidden_cards','hidden_topics','visitors','visits','word_reports'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
  foreach t in array array['hidden_cards','hidden_topics'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('drop policy if exists "Public read" on public.%I', t);
    execute format('create policy "Public read" on public.%I for select to anon, authenticated using (true)', t);
  end loop;
  for f in
    select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and (p.proname like 'admin\_%' or p.proname in
      ('is_admin','record_visit','audience_totals','report_word','clean_nickname',
       'ranked_unlock','ranked_build','ranked_status','ranked_standings','set_ranked_nickname'))
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;

grant execute on function
  public.is_admin(), public.record_visit(uuid, text, text, text, text), public.report_word(uuid, text, text)
  to anon, authenticated;
grant execute on function
  public.ranked_status(text), public.set_ranked_nickname(text),
  public.admin_words(text, text, text, text, boolean, int, int), public.admin_word(uuid),
  public.admin_same_term(text, text, uuid), public.admin_save_word(uuid, jsonb, timestamptz),
  public.admin_set_word_hidden(uuid, boolean),
  public.admin_topics(text), public.admin_save_topic(uuid, text, jsonb), public.admin_set_topic_hidden(uuid, boolean),
  public.admin_order_topics(text, uuid[]), public.admin_save_level(uuid, text, text),
  public.admin_audience(date, timestamptz), public.admin_overview(timestamptz),
  public.admin_reports(text), public.admin_resolve_reports(uuid, text),
  public.admin_users(text, int, int), public.admin_set_blocked(uuid, boolean), public.admin_rename_player(uuid, text)
  to authenticated;

-- Let the API see the new functions straight away.
notify pgrst, 'reload schema';

-- Shown under the editor when everything above has worked.
select 'Done: the admin panel is ready. Admins so far: ' || count(*) as result from public.admins;
