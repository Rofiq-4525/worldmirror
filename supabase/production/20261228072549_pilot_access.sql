-- Production only. Apply in the same transaction as the two base migrations.
-- An empty invitation list denies access. Never seed a subject in source control.
create table wm_private.pilot_invites (
  subject_hash text primary key check(subject_hash ~ '^[0-9a-f]{64}$'),
  active boolean not null default true
);
alter table wm_private.pilot_invites enable row level security;
revoke all on wm_private.pilot_invites from public, anon, authenticated;

create function wm_private.invited_google(subject text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists (select 1 from wm_private.pilot_invites
    where active and subject_hash=encode(sha256(convert_to(subject,'UTF8')),'hex'))
$$;
revoke execute on function wm_private.invited_google(text) from public, anon, authenticated;

-- The signup guard is an early rejection only. The provider-owned identity
-- and OAuth session below are authoritative, never a user-editable profile.
create function wm_private.pilot_signup() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.raw_app_meta_data->>'provider' is distinct from 'google'
    or not wm_private.invited_google(new.raw_user_meta_data->>'sub') then
    raise exception 'Invitation required' using errcode='42501';
  end if;
  return new;
end $$;
revoke execute on function wm_private.pilot_signup() from public, anon, authenticated;
create trigger wm_pilot_signup before insert on auth.users
  for each row execute function wm_private.pilot_signup();

create function wm_private.pilot_identity() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.provider is distinct from 'google' or not wm_private.invited_google(new.provider_id) then
    raise exception 'Invitation required' using errcode='42501';
  end if;
  return new;
end $$;
revoke execute on function wm_private.pilot_identity() from public, anon, authenticated;
create trigger wm_pilot_identity before insert or update of provider,provider_id,user_id on auth.identities
  for each row execute function wm_private.pilot_identity();

-- Every RLS policy resolves membership again, including for unexpired JWTs.
create or replace function wm_private.current_member() returns uuid
language sql stable security definer set search_path='' as $$
  select m.member_id from wm_private.members m
  join auth.sessions s on s.user_id=m.auth_id
  join auth.users u on u.id=m.auth_id
  where m.auth_id=auth.uid() and m.role='member' and u.email_confirmed_at is not null
    and u.deleted_at is null and (u.banned_until is null or u.banned_until<=now())
    and s.id=(auth.jwt()->>'session_id')::uuid and (s.not_after is null or s.not_after>now())
    and exists(select 1 from auth.mfa_amr_claims a
      where a.session_id=s.id and a.authentication_method='oauth')
    and exists(select 1 from auth.identities i where i.user_id=m.auth_id
      and i.provider='google' and i.identity_data->>'email_verified'='true'
      and lower(i.identity_data->>'email')=lower(u.email)
      and wm_private.invited_google(i.provider_id))
$$;
