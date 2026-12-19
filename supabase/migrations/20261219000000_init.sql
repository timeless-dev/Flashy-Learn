-- Flashy · initial schema
-- Run in the Supabase SQL editor, or with the CLI: `supabase db push`.
--
-- Content tables (languages → exams/levels/topics → cards/questions/characters)
-- are public-read and written only by the seed script (service role).
-- Learner tables are private to each user via row level security.
-- Safe to re-run: every statement is idempotent.

-- ─────────────────────────────────────────────────────────────────────────────
-- Content
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.languages (
  code             text primary key,               -- 'ko', 'ja', 'zh', 'es'
  name             text not null,                  -- 'Korean'
  native_name      text not null,                  -- '한국어'
  flag             text,
  tts_locale       text not null default 'en-US',  -- browser speech locale, 'ko-KR'
  script_name      text,                           -- 'Hangul' (null = no script guide)
  has_romanization boolean not null default true,
  is_active        boolean not null default false, -- inactive languages show as "coming soon"
  sort_order       int not null default 0,
  accent           text,
  tagline          text,
  created_at       timestamptz not null default now()
);

create table if not exists public.exams (
  id            uuid primary key default gen_random_uuid(),
  language_code text not null references public.languages(code) on delete cascade,
  slug          text not null,                     -- 'topik', 'jlpt', 'hsk', 'dele'
  name          text not null,
  full_name     text,
  description   text,
  unique (language_code, slug)
);

create table if not exists public.levels (
  id            uuid primary key default gen_random_uuid(),
  language_code text not null references public.languages(code) on delete cascade,
  exam_id       uuid references public.exams(id) on delete set null,
  slug          text not null,                     -- 'topik-1'
  tier          text,                              -- 'TOPIK I'
  name          text not null,                     -- 'Level 1'
  cefr          text,                              -- 'A1'
  description   text,
  target_words  int,
  sort_order    int not null default 0,
  unique (language_code, slug)
);

create table if not exists public.topics (
  id            uuid primary key default gen_random_uuid(),
  language_code text not null references public.languages(code) on delete cascade,
  slug          text not null,                     -- 'food'
  name          text not null,                     -- 'Food & Dining'
  native_name   text,                              -- '음식'
  description   text,
  icon          text,                              -- emoji
  color         text,                              -- palette key: pink, sky, emerald…
  sort_order    int not null default 0,
  unique (language_code, slug)
);

create table if not exists public.cards (
  id                   uuid primary key default gen_random_uuid(),
  language_code        text not null references public.languages(code) on delete cascade,
  key                  text not null,              -- stable slug used by the seed script
  type                 text not null default 'word' check (type in ('word','phrase','grammar')),
  term                 text not null,              -- 비빔밥
  romanization         text,                       -- bibimbap
  pronunciation        text,                       -- [비빔빱] when it differs from spelling
  ipa                  text,
  meaning              text not null,
  part_of_speech       text,
  example              text,
  example_romanization text,
  example_translation  text,
  mnemonic             text,
  notes                text,
  image_path           text,                       -- path in the "media" bucket or full URL
  audio_path           text,
  level_id             uuid references public.levels(id) on delete set null,
  frequency            int,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique (language_code, key)
);
create index if not exists cards_lang_level_idx on public.cards (language_code, level_id, frequency);

create table if not exists public.card_topics (
  card_id  uuid not null references public.cards(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  primary key (card_id, topic_id)
);
create index if not exists card_topics_topic_idx on public.card_topics (topic_id);

create table if not exists public.questions (
  id                      uuid primary key default gen_random_uuid(),
  language_code           text not null references public.languages(code) on delete cascade,
  key                     text not null,
  level_id                uuid references public.levels(id) on delete set null,
  topic_id                uuid references public.topics(id) on delete set null,
  kind                    text not null check (kind in ('vocabulary','grammar','reading','listening')),
  instruction             text,
  instruction_translation text,
  passage                 text,
  passage_translation     text,
  prompt                  text,
  prompt_translation      text,
  audio_text              text,                    -- spoken with TTS when no audio file
  audio_translation       text,
  audio_path              text,
  options                 jsonb not null,          -- [{ "text": "...", "translation": "..." }]
  answer                  int not null,            -- 0-based index into options
  explanation             text,
  created_at              timestamptz not null default now(),
  unique (language_code, key)
);
create index if not exists questions_lang_level_idx on public.questions (language_code, level_id, kind);

create table if not exists public.characters (
  id                   uuid primary key default gen_random_uuid(),
  language_code        text not null references public.languages(code) on delete cascade,
  char                 text not null,
  name                 text,
  kind                 text not null,              -- consonant | double_consonant | vowel | compound_vowel …
  romanization         text,
  ipa                  text,
  sound_hint           text,
  sample_syllable      text,
  example_term         text,
  example_romanization text,
  example_meaning      text,
  mnemonic             text,
  audio_path           text,
  sort_order           int not null default 0,
  unique (language_code, char)
);

-- Views the app reads (slugs + counts resolved server-side)
create or replace view public.card_view with (security_invoker = on) as
select
  c.id, c.language_code, c.key, c.type, c.term, c.romanization, c.pronunciation, c.ipa,
  c.meaning, c.part_of_speech, c.example, c.example_romanization, c.example_translation,
  c.mnemonic, c.notes, c.image_path, c.audio_path, c.frequency,
  l.slug as level_slug,
  l.sort_order as level_order,
  coalesce(
    (select array_agg(t.slug order by t.sort_order)
       from public.card_topics ct join public.topics t on t.id = ct.topic_id
      where ct.card_id = c.id),
    '{}'::text[]
  ) as topic_slugs
from public.cards c
left join public.levels l on l.id = c.level_id;

create or replace view public.topic_view with (security_invoker = on) as
select t.*, (select count(*) from public.card_topics ct where ct.topic_id = t.id)::int as card_count
from public.topics t;

create or replace view public.level_view with (security_invoker = on) as
select l.*, e.slug as exam_slug,
       (select count(*) from public.cards c where c.level_id = l.id)::int as card_count
from public.levels l
left join public.exams e on e.id = l.exam_id;

create or replace view public.question_stats with (security_invoker = on) as
select q.language_code, l.slug as level_slug, q.kind, count(*)::int as count
from public.questions q
left join public.levels l on l.id = q.level_id
group by q.language_code, l.slug, q.kind;

create or replace view public.question_view with (security_invoker = on) as
select q.*, l.slug as level_slug, t.slug as topic_slug
from public.questions q
left join public.levels l on l.id = q.level_id
left join public.topics t on t.id = q.topic_id;

-- New cards for a learner, in curriculum order (level, then frequency),
-- skipping the ones they already know. Array param → no URL length limits.
create or replace function public.get_new_cards(
  p_lang text, p_topic text default null, p_level text default null,
  p_exclude uuid[] default '{}', p_limit int default 10
) returns setof public.card_view
language sql stable security invoker set search_path = public as $$
  select * from public.card_view v
  where v.language_code = p_lang
    and (p_topic is null or p_topic = any(v.topic_slugs))
    and (p_level is null or v.level_slug = p_level)
    and not (v.id = any(coalesce(p_exclude, '{}')))
  order by v.level_order nulls last, v.frequency nulls last, v.key
  limit greatest(0, least(p_limit, 200));
$$;

create or replace function public.get_random_cards(
  p_lang text, p_topic text default null, p_level text default null, p_limit int default 10
) returns setof public.card_view
language sql volatile security invoker set search_path = public as $$
  select * from public.card_view v
  where v.language_code = p_lang
    and (p_topic is null or p_topic = any(v.topic_slugs))
    and (p_level is null or v.level_slug = p_level)
  order by random()
  limit greatest(0, least(p_limit, 200));
$$;

create or replace function public.get_random_questions(
  p_lang text, p_level text default null, p_kind text default null, p_limit int default 10
) returns setof public.question_view
language sql volatile security invoker set search_path = public as $$
  select * from public.question_view q
  where q.language_code = p_lang
    and (p_level is null or q.level_slug = p_level)
    and (p_kind is null or q.kind = p_kind)
  order by random()
  limit greatest(0, least(p_limit, 100));
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Learner data
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  settings     jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- FSRS state per learner per card. `fsrs` holds the full scheduler card;
-- the other columns are copies for querying (due dates, mastery stats).
create table if not exists public.user_cards (
  user_id       uuid not null references auth.users(id) on delete cascade,
  card_id       uuid not null references public.cards(id) on delete cascade,
  language_code text not null,
  due           timestamptz not null,
  state         smallint not null default 0,      -- 0 new · 1 learning · 2 review · 3 relearning
  stability     double precision not null default 0,
  reps          int not null default 0,
  lapses        int not null default 0,
  last_review   timestamptz,
  level_slug    text,
  topic_slugs   text[] not null default '{}',
  fsrs          jsonb not null,
  updated_at    timestamptz not null default now(),
  primary key (user_id, card_id)
);
create index if not exists user_cards_due_idx on public.user_cards (user_id, language_code, due);

create table if not exists public.review_logs (
  id            bigint generated always as identity primary key,
  user_id       uuid not null references auth.users(id) on delete cascade,
  card_id       uuid not null references public.cards(id) on delete cascade,
  language_code text not null,
  rating        smallint not null check (rating between 1 and 4),
  state_before  smallint not null,
  reviewed_at   timestamptz not null default now(),
  duration_ms   int not null default 0,
  mode          text not null default 'flashcards'
);
create index if not exists review_logs_user_idx on public.review_logs (user_id, language_code, reviewed_at);

create table if not exists public.daily_activity (
  user_id       uuid not null references auth.users(id) on delete cascade,
  language_code text not null,
  day           date not null,                    -- learner's local day
  reviews       int not null default 0,
  new_cards     int not null default 0,
  quiz_answers  int not null default 0,
  quiz_correct  int not null default 0,
  xp            int not null default 0,
  primary key (user_id, language_code, day)
);

create table if not exists public.quiz_attempts (
  id            bigint generated always as identity primary key,
  user_id       uuid not null references auth.users(id) on delete cascade,
  language_code text not null,
  mode          text not null,
  topic_slug    text,
  level_slug    text,
  total         int not null,
  correct       int not null,
  duration_ms   int not null default 0,
  created_at    timestamptz not null default now()
);

-- Atomic increment of today's counters (negative deltas are used by "undo").
create or replace function public.bump_activity(
  p_lang text, p_day date,
  p_reviews int default 0, p_new_cards int default 0,
  p_quiz_answers int default 0, p_quiz_correct int default 0, p_xp int default 0
) returns void
language sql security invoker set search_path = public as $$
  insert into public.daily_activity as d (user_id, language_code, day, reviews, new_cards, quiz_answers, quiz_correct, xp)
  values (auth.uid(), p_lang, p_day, greatest(p_reviews,0), greatest(p_new_cards,0),
          greatest(p_quiz_answers,0), greatest(p_quiz_correct,0), greatest(p_xp,0))
  on conflict (user_id, language_code, day) do update set
    reviews      = greatest(0, d.reviews + p_reviews),
    new_cards    = greatest(0, d.new_cards + p_new_cards),
    quiz_answers = greatest(0, d.quiz_answers + p_quiz_answers),
    quiz_correct = greatest(0, d.quiz_correct + p_quiz_correct),
    xp           = greatest(0, d.xp + p_xp);
$$;

-- Create a profile row for every new auth user.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─────────────────────────────────────────────────────────────────────────────
-- Row level security
-- ─────────────────────────────────────────────────────────────────────────────

alter table public.languages   enable row level security;
alter table public.exams       enable row level security;
alter table public.levels      enable row level security;
alter table public.topics      enable row level security;
alter table public.cards       enable row level security;
alter table public.card_topics enable row level security;
alter table public.questions   enable row level security;
alter table public.characters  enable row level security;

do $$
declare t text;
begin
  foreach t in array array['languages','exams','levels','topics','cards','card_topics','questions','characters'] loop
    execute format('drop policy if exists "Public read" on public.%I', t);
    execute format('create policy "Public read" on public.%I for select to anon, authenticated using (true)', t);
  end loop;
end $$;

alter table public.profiles       enable row level security;
alter table public.user_cards     enable row level security;
alter table public.review_logs    enable row level security;
alter table public.daily_activity enable row level security;
alter table public.quiz_attempts  enable row level security;

drop policy if exists "Own profile" on public.profiles;
create policy "Own profile" on public.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

do $$
declare t text;
begin
  foreach t in array array['user_cards','review_logs','daily_activity','quiz_attempts'] loop
    execute format('drop policy if exists "Own rows" on public.%I', t);
    execute format(
      'create policy "Own rows" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))',
      t
    );
  end loop;
end $$;

grant select on public.card_view, public.topic_view, public.level_view, public.question_stats, public.question_view to anon, authenticated;
grant execute on function public.get_new_cards(text, text, text, uuid[], int) to anon, authenticated;
grant execute on function public.get_random_cards(text, text, text, int) to anon, authenticated;
grant execute on function public.get_random_questions(text, text, text, int) to anon, authenticated;
grant execute on function public.bump_activity(text, date, int, int, int, int, int) to authenticated;

-- Explicit table privileges. Supabase grants these by default, but projects created
-- with "automatically expose new tables" turned off need them spelled out.
-- Row level security above still decides which rows each role can see.
grant usage on schema public to anon, authenticated, service_role;
grant select on public.languages, public.exams, public.levels, public.topics,
  public.cards, public.card_topics, public.questions, public.characters to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.user_cards,
  public.review_logs, public.daily_activity, public.quiz_attempts to authenticated;
grant all on public.languages, public.exams, public.levels, public.topics,
  public.cards, public.card_topics, public.questions, public.characters,
  public.profiles, public.user_cards, public.review_logs, public.daily_activity,
  public.quiz_attempts to service_role;
grant select on public.card_view, public.topic_view, public.level_view,
  public.question_stats, public.question_view to service_role;

-- Storage: the public "media" bucket (card images, pronunciation audio) is created
-- by `npm run seed` through the Storage API. Public buckets serve files without
-- any policy, so nothing here touches the storage schema.
