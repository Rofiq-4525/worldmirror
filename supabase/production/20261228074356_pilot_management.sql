-- Owner is provisioned separately, never inferred from signup order.
create table wm_private.pilot_owner (
  singleton boolean primary key default true check(singleton),
  member_id uuid not null references wm_private.members(member_id)
);
create table wm_private.pilot_guests (
  email text primary key check (email=lower(trim(email)) and length(email) between 3 and 254),
  subject_hash text unique references wm_private.pilot_invites(subject_hash),
  created_at timestamptz not null default now()
);
create table wm_private.daily_copies (
  day date primary key, saved_at timestamptz not null, payload jsonb not null
);
alter table wm_private.pilot_owner enable row level security;
alter table wm_private.pilot_guests enable row level security;
alter table wm_private.daily_copies enable row level security;
revoke all on wm_private.pilot_owner, wm_private.pilot_guests, wm_private.daily_copies from public,anon,authenticated;

create function wm_private.daily_copy() returns void language plpgsql set search_path='' as $$
declare today date:=(now() at time zone 'Asia/Dhaka')::date;
begin
  insert into wm_private.daily_copies(day,saved_at,payload)
  select today,now(),jsonb_build_object(
    'format',1,
    'members',array(select m from wm_private.members m),
    'invites',array(select i from wm_private.pilot_invites i),
    'guests',array(select g from wm_private.pilot_guests g),
    'owner',array(select o from wm_private.pilot_owner o),
    'profiles',array(select p from public.wm_profiles p),
    'notes',array(select n from public.wm_notes n),
    'activity',array(select a from public.wm_activity a),
    'cards',array(select c from public.wm_member_cards c),
    'posts',array(select p from public.wm_posts p),
    'comments',array(select c from public.wm_comments c))
  on conflict(day) do nothing;
  delete from wm_private.daily_copies where day<today-6;
end $$;
revoke execute on function wm_private.daily_copy() from public,anon,authenticated;

create or replace function wm_private.pilot_signup() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.raw_app_meta_data->>'provider' is distinct from 'google'
    or not (wm_private.invited_google(new.raw_user_meta_data->>'sub') or
      exists(select from wm_private.pilot_guests where email=lower(new.email)
        and subject_hash is null and created_at>now()-interval '7 days')) then
    raise exception 'Invitation required' using errcode='42501';
  end if;
  return new;
end $$;

-- Bind the invitation only during creation of a verified Google identity.
create or replace function wm_private.pilot_identity() returns trigger
language plpgsql security definer set search_path='' as $$
declare h text:=encode(sha256(convert_to(new.provider_id,'UTF8')),'hex');
begin
  if new.provider='google' then
    if wm_private.invited_google(new.provider_id) then return new; end if;
    if tg_op='INSERT' and new.identity_data->>'email_verified'='true'
      and new.identity_data->>'sub'=new.provider_id and h is not null
      and exists(select from auth.users u where u.id=new.user_id
        and lower(u.email)=lower(new.identity_data->>'email'))
      and exists(select from wm_private.pilot_guests where email=lower(new.identity_data->>'email')
        and subject_hash is null and created_at>now()-interval '7 days' for update) then
      insert into wm_private.pilot_invites(subject_hash) values(h);
      update wm_private.pilot_guests set subject_hash=h where email=lower(new.identity_data->>'email');
      return new;
    end if;
  end if;
  raise exception 'Invitation required' using errcode='42501';
end $$;

create function wm_private.manage_pilot(action text,address text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare target text:=lower(trim(address)); h text;
begin
  if not exists(select from wm_private.pilot_owner where member_id=wm_private.current_member()) then
    if action='list' then return null; end if;
    raise exception 'Denied' using errcode='42501';
  end if;
  if action is distinct from 'list' then
    perform pg_advisory_xact_lock(782216);
    if target is null or target !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
      or length(target)>254 or exists(select from auth.users where id=auth.uid() and lower(email)=target)
      then raise exception 'Invalid address'; end if;
    if action in ('allow','resume') and (select count(*) from wm_private.pilot_guests g
      left join wm_private.pilot_invites i using(subject_hash)
      where i.active or (g.subject_hash is null and g.created_at>now()-interval '7 days'))>=20
      then raise exception 'Pilot full'; end if;
    if action='allow' then
      insert into wm_private.pilot_guests(email) values(target)
        on conflict(email) do update set created_at=now()
        where pilot_guests.subject_hash is null and pilot_guests.created_at<=now()-interval '7 days';
    elsif action='cancel' then
      delete from wm_private.pilot_guests where email=target and subject_hash is null;
    elsif action in ('pause','resume') then
      select subject_hash into h from wm_private.pilot_guests where email=target for update;
      update wm_private.pilot_invites set active=(action='resume')
        where subject_hash=h and active<>(action='resume');
    else raise exception 'Unknown action';
    end if;
    if not found then raise exception 'Refresh required'; end if;
  end if;
  return jsonb_build_object('savedAt',(select max(saved_at) from wm_private.daily_copies),
    'members',coalesce((select jsonb_agg(jsonb_build_object('email',g.email,'state',
      case when i.active then 'Active' when i.active=false then 'Paused'
      when g.created_at<=now()-interval '7 days' then 'Expired' else 'Pending' end)
      order by g.email) from wm_private.pilot_guests g left join wm_private.pilot_invites i using(subject_hash)),'[]'::jsonb));
end $$;
create function public.wm_manage_pilot(action text,address text) returns jsonb
language sql security invoker set search_path='' as $$select wm_private.manage_pilot(action,address)$$;
revoke execute on function wm_private.manage_pilot(text,text),public.wm_manage_pilot(text,text) from public,anon;
grant execute on function wm_private.manage_pilot(text,text),public.wm_manage_pilot(text,text) to authenticated;
