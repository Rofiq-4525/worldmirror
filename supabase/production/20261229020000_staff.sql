-- Retire the old passwordless writing path. The owner is still verified by current_member().
revoke execute on function wm_editor.submit from wm_azim_ahmed;
create or replace function wm_editor.submit(section_key text,doc jsonb,item_id uuid default null,rev int default 0)
returns jsonb language plpgsql set search_path='' as $$
begin raise exception 'Sign in through Admin' using errcode='42501'; end $$;
alter table wm_editor.agents
  add column kind text not null default 'agent' check(kind in ('person','agent')),
  add column passhash text,
  add column can_publish boolean not null default false,
  add column failed int not null default 0,
  add column locked_until timestamptz,
  add column revision int not null default 1;
update wm_editor.agents set active=false,sections=array['news','community','library','courses','home','country','region'];
insert into wm_editor.agents(handle,display_name,kind,sections) values
 ('owner','Super Admin','person',array['news','community','library','courses','home','country','region']);
create table wm_editor.sessions(
 digest bytea primary key, staff text not null references wm_editor.agents, expires timestamptz not null
);
create table wm_editor.files(
 id uuid primary key default gen_random_uuid(), staff text not null references wm_editor.agents,
 section text not null, mime text not null, payload bytea not null, created timestamptz not null default now()
);
create table wm_editor.access_log(
 staff text not null,event text not null,changed timestamptz not null default now()
);
alter table wm_editor.sessions enable row level security;
alter table wm_editor.files enable row level security;
alter table wm_editor.access_log enable row level security;
revoke all on all tables in schema wm_editor from public,anon,authenticated,wm_azim_ahmed;

create function public.wm_team(command jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare act text:=command->>'action'; login text:=lower(trim(command->>'login'));
 secret text:=command->>'password'; scopes text[]; member wm_editor.agents; display text:=trim(command->>'name');
begin
 if not exists(select from wm_private.pilot_owner where member_id=wm_private.current_member())
   then raise exception 'Owner required' using errcode='42501'; end if;
 if act is distinct from 'list' then
   if login is null or login!~'^[a-z][a-z0-9_.-]{2,39}$' or login in ('owner','admin','superadmin')
     then raise exception 'Invalid ID'; end if;
   select * into member from wm_editor.agents where handle=login for update;
   if coalesce(member.revision,0) is distinct from (command->>'revision')::int
     then raise exception 'Reload' using errcode='40001'; end if;
   if act='dismiss' and member.handle is not null then
     update wm_editor.agents set active=false,can_publish=false,passhash=null,revision=revision+1 where handle=login;
   elsif act='save' then
     select array_agg(distinct s) into scopes from jsonb_array_elements_text(command->'sections') s;
     if coalesce(length(display),0) not between 1 and 80 or scopes is null
       or array_position(scopes,null) is not null or not scopes <@ array['news','community','library','courses','home','country','region']
       or (member.passhash is null and nullif(secret,'') is null)
       or (nullif(secret,'') is not null and (length(trim(secret))<14 or octet_length(secret)>64))
       then raise exception 'Invalid fields'; end if;
     insert into wm_editor.agents(handle,display_name,sections,kind,can_publish,passhash)
       values(login,display,scopes,command->>'kind',coalesce((command->>'publish')::boolean,false),
        case when nullif(secret,'') is null then member.passhash else extensions.crypt(secret,extensions.gen_salt('bf',11)) end)
       on conflict(handle) do update set display_name=excluded.display_name,sections=excluded.sections,
       kind=excluded.kind,can_publish=excluded.can_publish,passhash=excluded.passhash,active=true,
       failed=0,locked_until=null,revision=wm_editor.agents.revision+1;
   else raise exception 'Invalid action'; end if;
   delete from wm_editor.sessions where staff=login;
   insert into wm_editor.access_log(staff,event) values(login,act);
 end if;
 return jsonb_build_object('members',coalesce((select jsonb_agg(jsonb_build_object(
   'login',handle,'name',display_name,'kind',kind,'publish',can_publish,'sections',sections,
   'active',active,'revision',revision) order by handle) from wm_editor.agents where handle<>'owner'),'[]'::jsonb));
end $$;
revoke all on function public.wm_team from public,anon;
grant execute on function public.wm_team to authenticated;

create function public.wm_staff_login(login text,secret text) returns text
language plpgsql security definer set search_path='' as $$
declare m wm_editor.agents; token text;
begin
 if secret is null or octet_length(secret) not between 14 and 64 then return null; end if;
 select * into m from wm_editor.agents where handle=lower(trim(login)) and handle<>'owner' for update;
 if not found or not m.active or m.passhash is null or m.locked_until>now() then return null; end if;
 if extensions.crypt(secret,m.passhash) is distinct from m.passhash then
   update wm_editor.agents set failed=case when failed>=4 then 0 else failed+1 end,
     locked_until=case when failed>=4 then now()+interval '15 minutes' end where handle=m.handle;
   return null;
 end if;
 update wm_editor.agents set failed=0,locked_until=null where handle=m.handle;
 delete from wm_editor.sessions where expires<=now();
 token:=encode(extensions.gen_random_bytes(32),'hex');
 insert into wm_editor.sessions values(sha256(convert_to(token,'UTF8')),m.handle,now()+interval '8 hours');
 insert into wm_editor.access_log(staff,event) values(m.handle,'login');
 return token;
end $$;
revoke all on function public.wm_staff_login from public,authenticated;
grant execute on function public.wm_staff_login to anon;

create function wm_editor.actor(bearer text) returns text language plpgsql set search_path='' as $$
declare who text;
begin
 if bearer is null then
   if exists(select from wm_private.pilot_owner where member_id=wm_private.current_member()) then return 'owner'; end if;
 else
   select a.handle into who from wm_editor.agents a join wm_editor.sessions s on s.staff=a.handle
     where s.digest=sha256(convert_to(bearer,'UTF8')) and s.expires>now() and a.active and a.handle<>'owner'
     for share of a,s;
   if found then return who; end if;
 end if;
 raise exception 'Sign in required' using errcode='42501';
end $$;
revoke all on function wm_editor.actor from public,anon,authenticated;
create or replace function wm_editor.save_item(who text, section_key text, doc jsonb, item_id uuid, rev int)
returns jsonb language plpgsql set search_path='' as $$
declare r wm_editor.items;
begin
  if not exists(select from wm_editor.agents where handle=who and active and section_key=any(sections))
    then raise exception 'Editor unavailable' using errcode='42501'; end if;
  if doc is null or jsonb_typeof(doc)<>'object' or octet_length(doc::text)>80000
    or doc-array['title','body','image','link','byline','topic','country','tone','place','capital','population','language','phone','area','asset','format']::text[]<>'{}'::jsonb
    or exists(select from jsonb_each(doc) where jsonb_typeof(value)<>'string')
    or coalesce(length(trim(doc->>'title')),0) not between 1 and 180
    or coalesce(length(trim(doc->>'body')),0) not between 1 and 20000
    or length(doc->>'byline')>100 or length(doc->>'topic')>80
    or length(doc->>'link')>1500 or length(doc->>'image')>1500
    or coalesce(doc->>'link','')!~'^(https://[^[:space:]]+)?$'
    or coalesce(doc->>'image','')!~'^(https://res[.]cloudinary[.]com/d5vjnkoy/image/upload/[A-Za-z0-9_.,%/-]+)?$'
    or (section_key='news' and (coalesce(doc->>'tone','') not in ('Positive','Negative')
      or coalesce(doc->>'country','')!~'^[A-Z]{2}$' or coalesce(doc->>'link','')=''))
    then raise exception 'Invalid publication'; end if;
  if (section_key in ('country','region') and coalesce(length(trim(doc->>'place')),0) not between 1 and 120)
    or (coalesce(doc->>'asset','')<>'' and not exists(select from wm_editor.files f
      where f.id=(doc->>'asset')::uuid and f.section=section_key and f.mime=doc->>'format'))
    then raise exception 'Invalid place or file'; end if;
  if item_id is null and rev=0 then
    insert into wm_editor.items(editor,section,draft) values(who,section_key,doc) returning * into r;
  else
    update wm_editor.items set draft=doc,version=version+1,changed=clock_timestamp()
      where id=item_id and version=rev and section=section_key returning * into r;
    if not found then raise exception 'Reload revision' using errcode='40001'; end if;
  end if;
  insert into wm_editor.events values(r.id,r.version,who,'draft',default,doc);
  return jsonb_build_object('id',r.id,'version',r.version);
end $$;
revoke all on function wm_editor.save_item from public,anon,authenticated,wm_azim_ahmed;

create function wm_editor.desk(bearer text,command jsonb)
returns jsonb language plpgsql set search_path='' as $$
declare who text:=wm_editor.actor(bearer); member wm_editor.agents; bytes bytea; asset uuid; r wm_editor.items; act text:=command->>'action'; target uuid:=(command->>'id')::uuid;
  rev int:=(command->>'version')::int; skip_rows int:=greatest(0,(command->>'offset')::int);
begin
  select * into strict member from wm_editor.agents where handle=who;
  if command?'actor' and (command->>'actor') is distinct from who then raise exception 'Account changed' using errcode='42501'; end if;
  if act='logout' then
    delete from wm_editor.sessions where digest=sha256(convert_to(bearer,'UTF8'));
    return '{}'::jsonb;
  elsif act='session' then
    return jsonb_build_object('login',who,'name',member.display_name,'sections',member.sections,'publish',member.can_publish);
  elsif act='upload' then
    if not coalesce((command->>'section')=any(member.sections),false) or length(command->>'bytes')>2800000
      then raise exception 'Invalid upload'; end if;
    bytes:=decode(command->>'bytes','base64');
    if bytes is null or length(bytes) not between 8 and 2097152 or not coalesce(case command->>'mime'
      when 'image/jpeg' then substring(bytes,1,3)=decode('ffd8ff','hex')
      when 'image/png' then substring(bytes,1,8)=decode('89504e470d0a1a0a','hex')
      when 'application/pdf' then substring(bytes,1,5)=decode('255044462d','hex') else false end,false)
      then raise exception 'Unsupported file'; end if;
    perform pg_advisory_xact_lock(676776);
    delete from wm_editor.files f where created<now()-interval '1 day'
      and not exists(select from wm_editor.events where snapshot->>'asset'=f.id::text);
    if (select coalesce(sum(length(payload)),0) from wm_editor.files)+length(bytes)>67108864 then raise exception 'Storage full'; end if;
    insert into wm_editor.files(staff,section,mime,payload) values(who,command->>'section',command->>'mime',bytes) returning id into asset;
    return jsonb_build_object('asset',asset,'format',command->>'mime');
  elsif act in ('publish','withdraw') and (who<>'owner' and not member.can_publish) then
    raise exception 'No publishing permission' using errcode='42501';
  end if;
  if act='list' then
    return jsonb_build_object('editor',(select display_name from wm_editor.agents where handle='azim_ahmed'),
      'total',(select count(*) from wm_editor.items where section=any(member.sections)),
      'items',coalesce((select jsonb_agg(to_jsonb(x)) from (
        select i.id,i.version,i.section,i.draft,i.live,i.published,
          (select jsonb_agg(h) from (select event,actor,at_time,version from wm_editor.events
           where item=i.id order by version desc limit 10) h) as history
        from wm_editor.items i where i.section=any(member.sections) order by changed desc,id limit 10 offset skip_rows) x),'[]'::jsonb));
  elsif act='draft' then
    return wm_editor.save_item(who,command->>'section',command->'doc',target,rev);
  elsif act='publish' then
    update wm_editor.items set live=draft,draft=null,version=version+1,changed=clock_timestamp(),published=now()
      where section=any(member.sections) and id=target and version=rev and draft is not null returning * into r;
  elsif act='withdraw' then
    update wm_editor.items set draft=coalesce(draft,live),live=null,version=version+1,changed=clock_timestamp(),published=null
      where section=any(member.sections) and id=target and version=rev and live is not null returning * into r;
  else raise exception 'Invalid action'; end if;
  if r.id is null then raise exception 'Reload revision' using errcode='40001'; end if;
  insert into wm_editor.events values(r.id,r.version,who,act,default,r.live);
  return jsonb_build_object('id',r.id,'version',r.version);
end $$;
revoke all on function wm_editor.desk from public,anon,authenticated;
create or replace function public.wm_editor_desk(command jsonb) returns jsonb language sql security definer set search_path='' as $$
 select wm_editor.desk(null,command)
$$;
create function public.wm_staff_desk(bearer text,command jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if bearer is null then raise exception 'Sign in' using errcode='42501'; end if;
 return wm_editor.desk(bearer,command);
end $$;
revoke all on function public.wm_staff_desk from public,authenticated;
grant execute on function public.wm_staff_desk to anon;

create function public.wm_file(file_id uuid,bearer text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare f wm_editor.files; who text;
begin
 select * into f from wm_editor.files where id=file_id;
 if not found then return null; end if;
 if not exists(select from wm_editor.items where live->>'asset'=file_id::text) then
   who:=wm_editor.actor(bearer);
   if who<>'owner' and not exists(select from wm_editor.agents where handle=who and f.section=any(sections))
     then return null; end if;
 end if;
 return jsonb_build_object('mime',f.mime,'bytes',encode(f.payload,'base64'));
end $$;
revoke all on function public.wm_file from public;
grant execute on function public.wm_file to anon,authenticated;
