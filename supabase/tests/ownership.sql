begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); sa uuid:=gen_random_uuid(); sb uuid:=gen_random_uuid();
  x uuid; y uuid; n uuid;
begin
  insert into auth.users(id,email_confirmed_at) values(a,now()),(b,now());
  insert into auth.sessions(id,user_id) values(sa,a),(sb,b);
  select member_id into strict x from wm_private.members where auth_id=a;
  select member_id into strict y from wm_private.members where auth_id=b;
  set local role authenticated;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'session_id',sa)::text,true);
  insert into public.wm_notes(owner_id,place,date,body) values(x,'Test',current_date,'Test') returning id into strict n;
  update public.wm_notes set body='Edited' where id=n and version=1;
  if not exists(select from public.wm_notes where id=n and version=2) then raise exception 'version'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',b,'session_id',sb)::text,true);
  if exists(select from public.wm_profiles where id=x) or exists(select from public.wm_notes where id=n) then raise exception 'read'; end if;
  update public.wm_notes set body='Forbidden' where id=n;
  if found then raise exception 'update'; end if;
  delete from public.wm_notes where id=n;
  if found then raise exception 'delete'; end if;
  begin
    insert into public.wm_notes(owner_id,place,date,body) values(x,'Test',current_date,'Forbidden');
    raise exception 'insert';
  exception when insufficient_privilege then null; end;
  begin
    update wm_private.members set role='disabled';
    raise exception 'roles';
  exception when insufficient_privilege then null; end;
  insert into public.wm_notes(owner_id,place,date,body) values(y,'Test',current_date,'Test');
  perform set_config('request.jwt.claims',json_build_object('sub',b,'session_id',sa)::text,true);
  if exists(select from public.wm_notes) then raise exception 'session'; end if;
  reset role;
end $$;
select 'ownership_passed' as result;
rollback;
