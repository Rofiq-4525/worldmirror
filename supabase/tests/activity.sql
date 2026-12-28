begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); sa uuid:=gen_random_uuid(); sb uuid:=gen_random_uuid();
  x uuid; y uuid; post uuid; topic text; seed text; section_name text;
begin
  insert into auth.users(id,email_confirmed_at) values(a,now()),(b,now());
  insert into auth.sessions(id,user_id) values(sa,a),(sb,b);
  select member_id into strict x from wm_private.members where auth_id=a;
  select member_id into strict y from wm_private.members where auth_id=b;
  set local role authenticated;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'session_id',sa)::text,true);
  select id into strict topic from public.wm_catalog where kind='cmTopics' and slot=0;
  select id into strict seed from public.wm_catalog where kind='cmSeed' and slot=0;
  foreach section_name in array array['community','reading','courses'] loop
    insert into public.wm_activity(owner_id,section,payload) values(x,section_name,'{}');
    update public.wm_activity set payload='{"saved":[]}' where owner_id=x and section=section_name and version=1;
    if not found then raise exception 'own progress'; end if;
    update public.wm_activity set payload='{}' where owner_id=x and section=section_name and version=1;
    if found then raise exception 'stale progress'; end if;
  end loop;
  insert into public.wm_member_cards(owner_id,nickname) values(x,'Test A');
  insert into public.wm_posts(owner_id,topic_id,body) values(x,topic,'Test post') returning id into strict post;
  perform set_config('request.jwt.claims',json_build_object('sub',b,'session_id',sb)::text,true);
  if exists(select from public.wm_activity where owner_id=x) then raise exception 'private read'; end if;
  update public.wm_activity set payload='{}' where owner_id=x;
  if found then raise exception 'private write'; end if;
  update public.wm_member_cards set nickname='Changed' where owner_id=x;
  if found then raise exception 'card owner'; end if;
  if not exists(select from public.wm_posts where id=post) then raise exception 'missing feed post'; end if;
  insert into public.wm_comments(owner_id,post_id,body) values(y,post,'Test comment');
  insert into public.wm_comments(owner_id,seed_id,body) values(y,seed,'Sample comment');
  begin
    insert into public.wm_posts(owner_id,topic_id,body) values(x,topic,'Invalid');
    raise exception 'wrong post author';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.wm_comments(owner_id,post_id,body) values(x,post,'Invalid');
    raise exception 'wrong comment author';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.wm_activity(owner_id,section,payload) values(x,'reading','{}');
    raise exception 'wrong progress owner';
  exception when insufficient_privilege then null; end;
  begin
    update public.wm_posts set body='Invalid' where id=post;
    raise exception 'unauthorized edit';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'session_id',sa)::text,true);
  if not exists(select from public.wm_comments where post_id=post and owner_id=y) then raise exception 'missing comment'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'session_id',sb)::text,true);
  if exists(select from public.wm_posts where id=post) then raise exception 'wrong session'; end if;
  reset role;
  if has_table_privilege('anon','public.wm_activity','select') or has_table_privilege('anon','public.wm_posts','select')
    then raise exception 'anonymous access'; end if;
end $$;
select 'member_activity_passed' as result;
rollback;
