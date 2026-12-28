-- Synthetic accounts in an isolated test database only.
begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); s uuid:=gen_random_uuid(); t uuid:=gen_random_uuid();
  owner uuid; guest text:='guest@example.invalid'; restored text;
begin
  insert into wm_private.pilot_invites(subject_hash) values(encode(sha256(convert_to('owner','UTF8')),'hex'));
  insert into auth.users(id,email,email_confirmed_at,raw_app_meta_data,raw_user_meta_data)
    values(a,'owner@example.invalid',now(),'{"provider":"google"}','{"sub":"owner"}');
  insert into auth.identities(user_id,provider,provider_id,identity_data)
    values(a,'google','owner','{"email":"owner@example.invalid","email_verified":true,"sub":"owner"}');
  insert into auth.sessions(id,user_id) values(s,a);
  insert into auth.mfa_amr_claims(session_id,authentication_method) values(s,'oauth');
  select member_id into strict owner from wm_private.members where auth_id=a;
  insert into wm_private.pilot_owner(member_id) values(owner);
  perform set_config('request.jwt.claims',json_build_object('sub',a,'session_id',s)::text,true);
  set local role authenticated;
  perform public.wm_manage_pilot('allow',guest);
  insert into public.wm_notes(owner_id,place,date,body) values(owner,'Fixture',current_date,'Sample');
  reset role;
  insert into auth.users(id,email,email_confirmed_at,raw_app_meta_data,raw_user_meta_data)
    values(b,guest,now(),'{"provider":"google"}','{"sub":"guest"}');
  begin
    insert into auth.identities(user_id,provider,provider_id,identity_data)
      values(b,'google','guest','{"email":"guest@example.invalid","email_verified":false,"sub":"guest"}');
    raise exception 'Unverified invitation accepted';
  exception when insufficient_privilege then null; end;
  insert into auth.identities(user_id,provider,provider_id,identity_data)
    values(b,'google','guest','{"email":"guest@example.invalid","email_verified":true,"sub":"guest"}');
  insert into auth.sessions(id,user_id) values(t,b);
  insert into auth.mfa_amr_claims(session_id,authentication_method) values(t,'oauth');
  perform set_config('request.jwt.claims',json_build_object('sub',b,'session_id',t)::text,true);
  set local role authenticated;
  if wm_private.current_member() is null or public.wm_manage_pilot('list','') is not null
    or exists(select from public.wm_notes) then raise exception 'Guest isolation failed'; end if;
  begin
    perform public.wm_manage_pilot('allow','second@example.invalid');
    raise exception 'Guest granted access';
  exception when insufficient_privilege then null; end;
  if has_table_privilege(current_user,'wm_private.daily_copies','SELECT')
    or has_function_privilege(current_user,'wm_private.daily_copy()','EXECUTE') then raise exception 'Copy exposed'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'session_id',s)::text,true);
  perform public.wm_manage_pilot('pause',guest);
  perform set_config('request.jwt.claims',json_build_object('sub',b,'session_id',t)::text,true);
  if wm_private.current_member() is not null then raise exception 'Pause failed'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'session_id',s)::text,true);
  perform public.wm_manage_pilot('resume',guest);
  for i in 1..19 loop perform public.wm_manage_pilot('allow',i||'@example.invalid'); end loop;
  begin
    perform public.wm_manage_pilot('allow','overflow@example.invalid');
    raise exception 'Limit failed';
  exception when raise_exception then if sqlerrm<>'Pilot full' then raise; end if; end;
  perform public.wm_manage_pilot('cancel','1@example.invalid');
  reset role;
  insert into wm_private.daily_copies values((now() at time zone 'Asia/Dhaka')::date-7,now(),'{}');
  perform wm_private.daily_copy();
  perform wm_private.daily_copy();
  if (select count(*) from wm_private.daily_copies)<>1 then raise exception 'Retention failed'; end if;
  select n.body into strict restored from wm_private.daily_copies c
    cross join lateral jsonb_populate_recordset(null::public.wm_notes,c.payload->'notes') n;
  if restored is distinct from 'Sample' then raise exception 'Recovery failed'; end if;
end $$;
rollback;
