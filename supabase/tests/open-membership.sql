-- Synthetic accounts in an isolated test database only.
begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); s uuid:=gen_random_uuid(); t uuid:=gen_random_uuid();
  owner uuid; guest text:='guest@example.invalid'; restored text;
begin
  insert into auth.users(id,email,email_confirmed_at,raw_app_meta_data,raw_user_meta_data)
    values(a,'owner@example.invalid',now(),'{"provider":"google"}','{"sub":"owner"}');
  insert into auth.identities(user_id,provider,provider_id,identity_data)
    values(a,'google','owner','{"email":"owner@example.invalid","email_verified":true,"sub":"owner"}');
  insert into auth.sessions(id,user_id) values(s,a);
  insert into auth.mfa_amr_claims(session_id,authentication_method) values(s,'oauth');
  select member_id into strict owner from wm_private.members where auth_id=a;
  -- Simulate the existing owner who predates public signup.
  delete from wm_private.pilot_guests where email='owner@example.invalid';
  insert into wm_private.pilot_owner(member_id) values(owner);
  perform set_config('request.jwt.claims',json_build_object('sub',a,'session_id',s)::text,true);
  set local role authenticated;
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
  reset role;
  if not exists(select from wm_private.members where auth_id=b and role='member') then raise exception 'Wrong default role'; end if;
  begin
    insert into auth.users(id,email,raw_app_meta_data) values(gen_random_uuid(),'test@example.invalid','{"provider":"email"}');
    raise exception 'Unexpected password registration';
  exception when insufficient_privilege then null; end;
  for i in 1..21 loop
    b:=gen_random_uuid();
    guest:='extra'||i||'@example.invalid';
    insert into auth.users(id,email,email_confirmed_at,raw_app_meta_data,raw_user_meta_data)
      values(b,guest,now(),'{"provider":"google"}','{"role":"admin"}');
    insert into auth.identities(user_id,provider,provider_id,identity_data)
      values(b,'google',i::text,jsonb_build_object('email',guest,'email_verified',true,'sub',i::text));
  end loop;
  if (select count(*) from wm_private.pilot_owner)<>1 or
      jsonb_array_length(public.wm_manage_pilot('list','')->'members')<>22 then raise exception 'Open enrollment failed'; end if;
  if exists(select from wm_private.members where role<>'member') then raise exception 'Role escalation'; end if;
  insert into public.wm_catalog values('topic-demo','cmTopics',0,'{}');
  set local role authenticated;
  insert into public.wm_posts(owner_id,topic_id,body,published) values
    (owner,'topic-demo','Private',false),(owner,'topic-demo','Public',true);
  insert into public.wm_comments(owner_id,post_id,body,published)
    select owner,id,'Reply',true from public.wm_posts;
  reset role;
  set local role anon;
  if (select count(id) from public.wm_posts)<>1 or (select count(id) from public.wm_comments)<>1
    or exists(select id from public.wm_posts where body='Private') then raise exception 'Guest visibility failed'; end if;
  if has_table_privilege(current_user,'public.wm_notes','SELECT') or
    has_table_privilege(current_user,'public.wm_activity','SELECT') or
    has_table_privilege(current_user,'public.wm_profiles','SELECT') then raise exception 'Private read'; end if;
  begin
    insert into public.wm_posts(owner_id,topic_id,body) values(owner,'topic-demo','Blocked');
    raise exception 'Guest post';
  exception when insufficient_privilege then null; end;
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
