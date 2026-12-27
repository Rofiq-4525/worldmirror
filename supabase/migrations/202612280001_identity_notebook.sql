create schema wm_private;
revoke all on schema wm_private from public, anon, authenticated;
create table wm_private.members (
  auth_id uuid primary key references auth.users(id) on delete cascade,
  member_id uuid unique not null default gen_random_uuid(),
  role text not null default 'member' check (role in ('member','disabled'))
);
alter table wm_private.members enable row level security;
revoke all on wm_private.members from public, anon, authenticated;

create table public.wm_profiles (
  id uuid primary key references wm_private.members(member_id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60)
);
create table public.wm_notes (
  owner_id uuid not null references public.wm_profiles(id) on delete cascade,
  id uuid not null default gen_random_uuid(),
  place text not null check (char_length(place) between 1 and 150),
  date date not null check (date between date '0001-01-01' and date '9999-12-31'),
  body text not null check (char_length(body) between 1 and 12000),
  version integer not null default 1,
  primary key(owner_id,id)
);
create function wm_private.enroll() returns trigger language plpgsql security definer set search_path='' as $$
declare member uuid;
begin
  insert into wm_private.members(auth_id) values(new.id) returning member_id into member;
  insert into public.wm_profiles values(member,coalesce(nullif(left(trim(new.raw_user_meta_data->>'display_name'),60),''),'Member'));
  return new;
end $$;
revoke execute on function wm_private.enroll() from public,anon,authenticated;
create trigger wm_enroll after insert on auth.users for each row execute function wm_private.enroll();

create function wm_private.current_member() returns uuid language sql stable security definer set search_path='' as $$
  select m.member_id from wm_private.members m
  join auth.sessions s on s.user_id=m.auth_id
  join auth.users u on u.id=m.auth_id
  where m.auth_id=auth.uid() and m.role='member' and u.email_confirmed_at is not null
    and s.id=(auth.jwt()->>'session_id')::uuid and (s.not_after is null or s.not_after>now())
$$;
revoke execute on function wm_private.current_member() from public,anon;
grant usage on schema wm_private to authenticated;
grant execute on function wm_private.current_member() to authenticated;
create function wm_private.bump() returns trigger language plpgsql set search_path='' as $$
begin new.version:=old.version+1; return new; end $$;
revoke execute on function wm_private.bump() from public,anon,authenticated;
create trigger wm_version before update on public.wm_notes for each row execute function wm_private.bump();
alter table public.wm_profiles enable row level security;
alter table public.wm_notes enable row level security;
revoke all on public.wm_profiles, public.wm_notes from public,anon,authenticated;
grant select on public.wm_profiles, public.wm_notes to authenticated;
grant insert(owner_id,place,date,body), update(place,date,body), delete on public.wm_notes to authenticated;
create policy self on public.wm_profiles for select to authenticated using (id=(select wm_private.current_member()));
create policy own on public.wm_notes for all to authenticated
 using (owner_id=(select wm_private.current_member())) with check (owner_id=(select wm_private.current_member()));
