-- Wordopus · feedback from visitors, shown in the admin panel
-- Run in the Supabase SQL editor after 20261226000000_admin.sql, or with `supabase db push`.
-- Safe to re-run. Run it again whenever you run the admin file again.

create table if not exists public.feedback (
  id         bigint generated always as identity primary key,
  user_id    uuid references auth.users(id) on delete set null,   -- null = a guest
  message    text not null check (char_length(message) between 1 and 2000),
  page       text check (char_length(page) <= 200),
  status     text not null default 'open' check (status in ('open','done')),
  created_at timestamptz not null default now(),
  settled_at timestamptz,
  settled_by uuid references auth.users(id) on delete set null
);
create index if not exists feedback_status_idx on public.feedback (status, created_at desc);
create index if not exists feedback_sender_idx on public.feedback (user_id, created_at);

create or replace function public.send_feedback(p_message text, p_page text default null) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  v_user    uuid := auth.uid();
  v_message text := btrim(coalesce(p_message, ''), e' \t\r\n');
  v_today   timestamptz := date_trunc('day', now() at time zone 'UTC') at time zone 'UTC';
begin
  if v_message = '' then raise exception 'Write a message first.'; end if;
  if char_length(v_message) > 2000 then raise exception 'Use at most 2000 characters.'; end if;

  perform pg_advisory_xact_lock(hashtextextended('feedback', 0));   -- the limits below have to hold
  if v_user is null and (select count(*) from public.feedback where user_id is null and created_at >= v_today) >= 200 then
    raise exception 'We got a lot of feedback today. Please try again tomorrow.';
  end if;
  if v_user is not null and (select count(*) from public.feedback where user_id = v_user and created_at >= v_today) >= 20 then
    raise exception 'That''s a lot of feedback for one day. Please try again tomorrow.';
  end if;
  -- Only an address on this site: the panel turns it into a link.
  insert into public.feedback (user_id, message, page)
  values (v_user, v_message, case when p_page ~ '^/([^/\\]|$)' then left(p_page, 200) end);
end;
$$;

create or replace function public.admin_feedback(p_status text default 'open') returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform public.admin_check();
  return (
    select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'message', f.message, 'page', f.page, 'created_at', f.created_at,
             'email', (select email from auth.users where id = f.user_id)) order by f.created_at desc, f.id desc), '[]'::jsonb)
    from (select * from public.feedback where status = p_status order by created_at desc, id desc limit 200) f
  );
end;
$$;

-- Marks a message as done, or opens it again.
create or replace function public.admin_settle_feedback(p_id bigint, p_status text) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  v_message text;
begin
  perform public.admin_check();
  if coalesce(p_status, '') not in ('open','done') then raise exception 'Mark feedback as open or done.'; end if;
  update public.feedback set status = p_status,
         settled_at = case when p_status = 'done' then now() end,
         settled_by = case when p_status = 'done' then auth.uid() end
  where id = p_id and status <> p_status returning message into v_message;
  if found then
    perform public.admin_note('feedback.' || p_status, p_id::text, left(v_message, 80), null, null);
  end if;
end;
$$;

-- Supabase grants new tables and functions to browser roles by default, so
-- everything is taken away first and given back by name.
alter table public.feedback enable row level security;
revoke all on public.feedback from public, anon, authenticated;
grant all on public.feedback to service_role;
revoke all on function public.send_feedback(text, text), public.admin_feedback(text), public.admin_settle_feedback(bigint, text)
  from public, anon, authenticated;
grant execute on function public.send_feedback(text, text) to anon, authenticated;
grant execute on function public.admin_feedback(text), public.admin_settle_feedback(bigint, text) to authenticated;

-- Let the API see the new functions straight away.
notify pgrst, 'reload schema';

-- Shown under the editor when everything above has worked.
select 'Done: feedback is ready. Messages so far: ' || count(*) as result from public.feedback;
