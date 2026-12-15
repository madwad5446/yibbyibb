-- YibbYibb global ratings. Run this once in Supabase: SQL Editor > New query > Run.
-- Players are anonymous: each phone has a random device id, one vote per card.

create table if not exists public.votes (
  device_id  uuid      not null,
  prompt_id  integer   not null,
  vote       smallint  not null check (vote in (1, -1)),
  updated_at timestamptz not null default now(),
  primary key (device_id, prompt_id)
);
create index if not exists votes_prompt_idx on public.votes (prompt_id);
create index if not exists votes_device_time_idx on public.votes (device_id, updated_at);

-- Lock the table: the app can only reach it through the two functions below.
alter table public.votes enable row level security;
revoke all on public.votes from anon, authenticated;

-- Cast or change votes. p_votes is a JSON array like [{"p":12,"v":1},{"p":40,"v":-1},{"p":7,"v":0}]
-- v: 1 = like, -1 = dislike, 0 = remove the vote (skip).
create or replace function public.cast_votes(p_device uuid, p_votes jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  item jsonb;
  recent int;
begin
  if jsonb_typeof(p_votes) <> 'array' or jsonb_array_length(p_votes) > 200 then
    raise exception 'invalid votes';
  end if;

  -- Basic abuse protection: at most 300 vote changes per phone per minute.
  select count(*) into recent from public.votes
   where device_id = p_device and updated_at > now() - interval '1 minute';
  if recent > 300 then
    raise exception 'slow down';
  end if;

  for item in select * from jsonb_array_elements(p_votes) loop
    if (item->>'p')::int < 1 or (item->>'p')::int > 10000000 then
      continue;
    end if;
    if (item->>'v')::int = 0 then
      delete from public.votes where device_id = p_device and prompt_id = (item->>'p')::int;
    elsif (item->>'v')::int in (1, -1) then
      insert into public.votes (device_id, prompt_id, vote, updated_at)
      values (p_device, (item->>'p')::int, (item->>'v')::smallint, now())
      on conflict (device_id, prompt_id)
      do update set vote = excluded.vote, updated_at = now();
    end if;
  end loop;
end;
$$;

-- Ratings for every card that has votes: {"12":[likes,dislikes], ...}
create or replace function public.get_ratings()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_object_agg(prompt_id::text, jsonb_build_array(likes, dislikes)), '{}'::jsonb)
  from (
    select prompt_id,
           count(*) filter (where vote = 1)  as likes,
           count(*) filter (where vote = -1) as dislikes
    from public.votes
    group by prompt_id
  ) t;
$$;

revoke all on function public.cast_votes(uuid, jsonb) from public;
revoke all on function public.get_ratings() from public;
grant execute on function public.cast_votes(uuid, jsonb) to anon;
grant execute on function public.get_ratings() to anon;
