-- One time only, in the same transaction as pilot_management.
-- The operator must first confirm that the sole account is the intended owner.
do $$
declare chosen uuid;
begin
  if (select count(*) from auth.users)<>1 or (select count(*) from wm_private.pilot_invites)<>1 then
    raise exception 'Expected exactly one approved owner';
  end if;
  select m.member_id into strict chosen from wm_private.members m
    join auth.users u on u.id=m.auth_id
    join auth.identities i on i.user_id=u.id and i.provider='google'
    where u.email_confirmed_at is not null and m.role='member'
      and i.identity_data->>'email_verified'='true' and lower(i.identity_data->>'email')=lower(u.email)
      and wm_private.invited_google(i.provider_id);
  insert into wm_private.pilot_owner(member_id) values(chosen);
end $$;
create extension if not exists pg_cron;
select cron.schedule('worldmirror-daily-copy','0 20 * * *','select wm_private.daily_copy()');
select wm_private.daily_copy();
