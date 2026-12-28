-- Synthetic accounts in an isolated test database only.
begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); s uuid:=gen_random_uuid(); t uuid:=gen_random_uuid();
  owner uuid; guest text:='guest@example.invalid'; result jsonb; target uuid;
  bearer text; blob jsonb; cmd jsonb; token2 text;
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
  begin perform public.wm_team('{"action":"list"}'); raise exception 'Member accessed Super Admin';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'session_id',s)::text,true);
  cmd:=jsonb_build_object('action','save','login','azim_ahmed','revision',1,'kind','agent','name','Azim Ahmed','sections',array['news','home'],'password',gen_random_uuid()::text);
  perform public.wm_team(cmd);
  reset role;
  set local role anon;
  if public.wm_staff_login('azim_ahmed',gen_random_uuid()::text) is not null then raise exception 'Wrong pass'; end if;
  bearer:=public.wm_staff_login('azim_ahmed',cmd->>'password');
  if bearer is null then raise exception 'Login failed'; end if;
  begin perform public.wm_staff_desk(bearer,'{"action":"draft","section":"courses","version":0,"doc":{"title":"T","body":"B"}}');
    raise exception 'Scope bypass'; exception when insufficient_privilege then null; end;
  blob:=public.wm_staff_desk(bearer,'{"action":"upload","section":"home","mime":"application/pdf","bytes":"JVBERi0xLjQK"}');
  result:=public.wm_staff_desk(bearer,jsonb_build_object('action','draft','section','home','version',0,'doc',blob||'{"title":"T","body":"B"}'));
  begin perform public.wm_staff_desk(bearer,result||'{"action":"publish"}'); raise exception 'Unexpected publish';
  exception when insufficient_privilege then null; end;
  reset role;
  set local role authenticated;
  perform public.wm_team(cmd||'{"revision":2,"publish":true,"password":""}');
  reset role;
  set local role anon;
  begin perform public.wm_staff_desk(bearer,'{"action":"session"}'); raise exception 'Old permissions survived';
  exception when insufficient_privilege then null; end;
  token2:=public.wm_staff_login('azim_ahmed',cmd->>'password');
  result:=public.wm_staff_desk(token2,result||'{"action":"publish"}');
  if public.wm_file((blob->>'asset')::uuid,null) is null then raise exception 'File unavailable'; end if;
  reset role;
  set local role authenticated;
  perform public.wm_team('{"action":"dismiss","revision":3,"login":"azim_ahmed"}');
  reset role;
  set local role anon;
  begin perform public.wm_staff_desk(token2,'{"action":"list"}'); raise exception 'Dismiss ineffective';
  exception when insufficient_privilege then null; end;
  if public.wm_staff_login('azim_ahmed',cmd->>'password') is not null then raise exception 'Dismissed login'; end if;
  reset role;
  set local role wm_azim_ahmed;
  begin perform wm_editor.submit('home','{"title":"T","body":"B"}'); raise exception 'Legacy access';
  exception when insufficient_privilege then null; end;
  reset role;
end $$;
rollback;
