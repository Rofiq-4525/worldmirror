-- Preserve existing membership, suspensions and owner assignments.
create or replace function wm_private.pilot_signup() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.raw_app_meta_data->>'provider' is distinct from 'google' or nullif(trim(new.email),'') is null then
    raise exception 'Google account required' using errcode='42501';
  end if;
  return new;
end $$;

create or replace function wm_private.pilot_identity() returns trigger
language plpgsql security definer set search_path='' as $$
declare h text:=encode(sha256(convert_to(new.provider_id,'UTF8')),'hex');
  address text:=lower(new.identity_data->>'email');
begin
  if new.provider is distinct from 'google' or nullif(new.provider_id,'') is null
    or new.identity_data->>'email_verified' is distinct from 'true'
    or new.identity_data->>'sub' is distinct from new.provider_id
    or not exists(select from auth.users u where u.id=new.user_id and lower(u.email)=address
      and u.raw_app_meta_data->>'provider'='google' and u.deleted_at is null)
    then raise exception 'Verified Google identity required' using errcode='42501'; end if;
  if tg_op='UPDATE' then
    if old.user_id is distinct from new.user_id or old.provider_id is distinct from new.provider_id
      or old.provider is distinct from new.provider then
      raise exception 'Cannot reassign identity' using errcode='42501';
    end if;
    return new;
  end if;
  if exists(select from auth.identities where user_id=new.user_id)
    or exists(select from wm_private.members m join wm_private.pilot_owner o on o.member_id=m.member_id
      where m.auth_id=new.user_id)
    then raise exception 'Existing account' using errcode='42501'; end if;
  insert into wm_private.pilot_invites(subject_hash) values(h) on conflict do nothing;
  if not wm_private.invited_google(new.provider_id) then
    raise exception 'Access paused' using errcode='42501';
  end if;
  insert into wm_private.pilot_guests(email,subject_hash) values(address,h)
    on conflict(email) do update set subject_hash=excluded.subject_hash
    where pilot_guests.subject_hash is null or pilot_guests.subject_hash=excluded.subject_hash;
  if not found then raise exception 'Account mismatch' using errcode='42501'; end if;
  return new;
end $$;

create or replace function wm_private.manage_pilot(action text,address text) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if not exists(select from wm_private.pilot_owner where member_id=wm_private.current_member()) then
    if action='list' then return null; end if;
    raise exception 'Denied' using errcode='42501';
  end if;
  if action in ('pause','resume') then
    update wm_private.pilot_invites i set active=(action='resume')
      from wm_private.pilot_guests g
      where g.subject_hash=i.subject_hash and g.email=lower(trim(address))
        and i.active<>(action='resume') and not exists(
          select from auth.identities ai where ai.user_id=auth.uid() and ai.provider='google'
          and encode(sha256(convert_to(ai.provider_id,'UTF8')),'hex')=i.subject_hash);
    if not found then raise exception 'Refresh required'; end if;
  elsif action is distinct from 'list' then raise exception 'Unknown action'; end if;
  return jsonb_build_object('savedAt',(select max(saved_at) from wm_private.daily_copies),
    'members',coalesce((select jsonb_agg(jsonb_build_object('email',g.email,'state',
      case when i.active then 'Active' else 'Paused' end) order by g.email)
      from wm_private.pilot_guests g join wm_private.pilot_invites i using(subject_hash)),'[]'::jsonb));
end $$;

-- Old clients and all pre-existing content retain the original audience.
alter table public.wm_posts add column published boolean not null default false;
alter table public.wm_comments add column published boolean not null default false;
alter table public.wm_member_cards add column published boolean not null default false;
grant insert(published) on public.wm_posts,public.wm_comments,public.wm_member_cards to authenticated;
grant update(published) on public.wm_member_cards to authenticated;
grant select(id,owner_id,topic_id,title,body,created_at) on public.wm_posts to anon;
grant select(id,owner_id,post_id,seed_id,body,created_at) on public.wm_comments to anon;
grant select(owner_id,nickname,bio,interests,version) on public.wm_member_cards to anon;
create policy public_posts on public.wm_posts for select to anon using (published);
create policy public_cards on public.wm_member_cards for select to anon using (published);
create policy public_comments on public.wm_comments for select to anon using (
  published and (seed_id is not null or exists(select from public.wm_posts p where p.id=post_id))
);
