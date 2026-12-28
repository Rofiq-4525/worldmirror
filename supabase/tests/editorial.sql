-- Synthetic accounts in an isolated test database only.
begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); s uuid:=gen_random_uuid(); t uuid:=gen_random_uuid();
  owner uuid; guest text:='guest@example.invalid'; result jsonb; target uuid;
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
  reset role;
  insert into auth.users(id,email,email_confirmed_at,raw_app_meta_data,raw_user_meta_data)
    values(b,guest,now(),'{"provider":"google"}','{"sub":"guest"}');
  insert into auth.identities(user_id,provider,provider_id,identity_data)
    values(b,'google','guest','{"email":"guest@example.invalid","email_verified":true,"sub":"guest"}');
  insert into auth.sessions(id,user_id) values(t,b);
  insert into auth.mfa_amr_claims(session_id,authentication_method) values(t,'oauth');
  perform set_config('request.jwt.claims',json_build_object('sub',b,'session_id',t)::text,true);
  set local role authenticated;
  begin
    perform public.wm_editor_desk('{"action":"list"}');
    raise exception 'Ordinary member accessed editor';
  exception when insufficient_privilege then null; end;
  reset role;
  set local role wm_azim_ahmed;
  result:=wm_editor.submit('community','{"title":"Trial","body":"First"}');
  target:=(result->>'id')::uuid;
  if has_table_privilege(current_user,'public.wm_notes','select') or
     has_function_privilege(current_user,'public.wm_editor_desk(jsonb)','execute') then raise exception 'Role too broad'; end if;
  reset role;
  set local role anon;
  if public.wm_publications('community',0)<>'[]'::jsonb then raise exception 'Draft leaked'; end if;
  reset role;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'session_id',s)::text,true);
  set local role authenticated;
  perform public.wm_editor_desk(result||'{"action":"publish"}');
  begin
    perform public.wm_editor_desk(result||'{"action":"publish"}');
    raise exception 'Stale approval accepted';
  exception when serialization_failure then null; end;
  reset role;
  set local role wm_azim_ahmed;
  result:=wm_editor.submit('community','{"title":"Trial","body":"Second"}',target,2);
  reset role;
  set local role authenticated;
  if public.wm_publications('community',0)#>>'{0,doc,body}' is distinct from 'First'
    then raise exception 'Revision visible'; end if;
  result:=public.wm_editor_desk(result||'{"action":"withdraw"}');
  if public.wm_publications('community',0)<>'[]'::jsonb or
     jsonb_array_length(public.wm_editor_desk('{"action":"list"}')#>'{items,0,history}')<>4
     then raise exception 'History or withdrawal error'; end if;
  perform public.wm_editor_desk('{"action":"draft","version":0,"section":"courses","doc":{"title":"Lesson","body":"Notes"}}');
  reset role;
end $$;
rollback;
