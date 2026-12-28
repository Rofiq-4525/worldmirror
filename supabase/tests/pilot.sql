-- Run only on an isolated database with the pilot schema and synthetic auth tables.
begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); s uuid:=gen_random_uuid(); owner uuid;
begin
  insert into wm_private.pilot_invites(subject_hash)
    values(encode(sha256(convert_to('allowed','UTF8')),'hex'));
  begin
    insert into auth.users(id,raw_app_meta_data,raw_user_meta_data)
      values(b,'{"provider":"google"}','{"sub":"outsider"}');
    raise exception 'Non-invited signup succeeded';
  exception when insufficient_privilege then null; end;
  begin
    insert into auth.users(id,raw_app_meta_data,raw_user_meta_data)
      values(b,'{"provider":"email"}','{"sub":"allowed"}');
    raise exception 'Password signup succeeded';
  exception when insufficient_privilege then null; end;
  insert into auth.users(id,email,email_confirmed_at,raw_app_meta_data,raw_user_meta_data)
    values(a,'one@example.invalid',now(),'{"provider":"google"}','{"sub":"allowed"}');
  begin
    insert into auth.identities(user_id,provider,provider_id) values(a,'google','outsider');
    raise exception 'Uninvited identity was linked';
  exception when insufficient_privilege then null; end;
  insert into auth.identities(user_id,provider,provider_id,identity_data)
    values(a,'google','allowed','{"email":"one@example.invalid","email_verified":true}');
  insert into auth.sessions(id,user_id) values(s,a);
  perform set_config('request.jwt.claims',json_build_object('sub',a,'session_id',s)::text,true);
  if wm_private.current_member() is not null then raise exception 'Non-OAuth access'; end if;
  insert into auth.mfa_amr_claims(session_id,authentication_method) values(s,'oauth');
  select member_id into strict owner from wm_private.members where auth_id=a;
  set local role authenticated;
  if wm_private.current_member() is distinct from owner then raise exception 'Owner denied'; end if;
  if has_table_privilege(current_user,'wm_private.pilot_invites','SELECT')
    or has_function_privilege(current_user,'wm_private.invited_google(text)','EXECUTE')
    then raise exception 'Invitation lookup exposed'; end if;
  insert into public.wm_notes(owner_id,place,date,body) values(owner,'Fixture',current_date,'Private');
  if (select count(*) from public.wm_notes)<>1 then raise exception 'Owner note missing'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',b,'session_id',s)::text,true);
  if exists(select from public.wm_notes) then raise exception 'Mismatched session read'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'session_id',s)::text,true);
  reset role;
  update auth.users set raw_user_meta_data='{"sub":"outsider"}' where id=a;
  if wm_private.current_member() is distinct from owner then raise exception 'Editable metadata changed access'; end if;
  update auth.identities set identity_data='{"email":"one@example.invalid","email_verified":false}' where user_id=a;
  if wm_private.current_member() is not null then raise exception 'Unverified access'; end if;
  update auth.identities set identity_data='{"email":"one@example.invalid","email_verified":true}' where user_id=a;
  update wm_private.pilot_invites set active=false;
  set local role authenticated;
  if exists(select from public.wm_notes) or exists(select from public.wm_profiles)
    or exists(select from public.wm_catalog) then raise exception 'Revocation failed'; end if;
  begin
    insert into public.wm_notes(owner_id,place,date,body) values(owner,'Fixture',current_date,'Denied');
    raise exception 'Revoked write succeeded';
  exception when insufficient_privilege then null; end;
  reset role;
end $$;
rollback;
