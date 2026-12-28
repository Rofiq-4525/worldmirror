-- Passwordless delegated principal. Only the trusted connector can assume it.
create role wm_azim_ahmed nologin noinherit;
grant wm_azim_ahmed to postgres;
create schema wm_editor;
revoke all on schema wm_editor from public,anon,authenticated;
grant usage on schema wm_editor to wm_azim_ahmed;
create table wm_editor.agents(
  handle text primary key, display_name text not null, manager text references wm_editor.agents,
  sections text[] not null, active boolean not null default true,
  check(manager is distinct from handle)
);
insert into wm_editor.agents values('azim_ahmed','Azim Ahmed',null,array['news','community','library','courses'],true);
create table wm_editor.items(
  id uuid primary key default gen_random_uuid(),
  editor text not null references wm_editor.agents, section text not null,
  version integer not null default 1, draft jsonb, live jsonb,
  changed timestamptz not null default clock_timestamp(), published timestamptz
);
create table wm_editor.events(
  item uuid references wm_editor.items, version integer, actor text not null,
  event text not null, at_time timestamptz not null default clock_timestamp(),
  snapshot jsonb, primary key(item,version)
);
alter table wm_editor.agents enable row level security;
alter table wm_editor.items enable row level security;
alter table wm_editor.events enable row level security;
revoke all on all tables in schema wm_editor from public,anon,authenticated,wm_azim_ahmed;
create index wm_editor_public on wm_editor.items(section,published desc) where live is not null;
create index wm_editor_recent on wm_editor.items(changed desc);

create function wm_editor.save_item(who text, section_key text, doc jsonb, item_id uuid, rev int)
returns jsonb language plpgsql set search_path='' as $$
declare r wm_editor.items;
begin
  if not exists(select from wm_editor.agents where handle='azim_ahmed' and active and section_key=any(sections))
    then raise exception 'Editor unavailable' using errcode='42501'; end if;
  if doc is null or jsonb_typeof(doc)<>'object' or octet_length(doc::text)>80000
    or doc-array['title','body','image','link','byline','topic','country','tone']::text[]<>'{}'::jsonb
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
  if item_id is null and rev=0 then
    insert into wm_editor.items(editor,section,draft) values('azim_ahmed',section_key,doc) returning * into r;
  else
    update wm_editor.items set draft=doc,version=version+1,changed=clock_timestamp()
      where id=item_id and version=rev and section=section_key and editor='azim_ahmed' returning * into r;
    if not found then raise exception 'Reload revision' using errcode='40001'; end if;
  end if;
  insert into wm_editor.events values(r.id,r.version,who,'draft',default,doc);
  return jsonb_build_object('id',r.id,'version',r.version);
end $$;
revoke all on function wm_editor.save_item from public,anon,authenticated,wm_azim_ahmed;

create function wm_editor.submit(section_key text,doc jsonb,item_id uuid default null,rev int default 0)
returns jsonb language sql security definer set search_path='' as $$
  select wm_editor.save_item('azim_ahmed',section_key,doc,item_id,rev)
$$;
revoke all on function wm_editor.submit from public,anon,authenticated;
grant execute on function wm_editor.submit to wm_azim_ahmed;

create function public.wm_editor_desk(command jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r wm_editor.items; act text:=command->>'action'; target uuid:=(command->>'id')::uuid;
  rev int:=(command->>'version')::int; skip_rows int:=greatest(0,(command->>'offset')::int);
begin
  if not exists(select from wm_private.pilot_owner where member_id=wm_private.current_member())
    then raise exception 'Owner required' using errcode='42501'; end if;
  if act='list' then
    return jsonb_build_object('editor',(select display_name from wm_editor.agents where handle='azim_ahmed'),
      'total',(select count(*) from wm_editor.items),
      'items',coalesce((select jsonb_agg(to_jsonb(x)) from (
        select i.id,i.version,i.section,i.draft,i.live,i.published,
          (select jsonb_agg(h) from (select event,actor,at_time,version from wm_editor.events
           where item=i.id order by version desc limit 10) h) as history
        from wm_editor.items i order by changed desc,id limit 10 offset skip_rows) x),'[]'::jsonb));
  elsif act='draft' then
    return wm_editor.save_item('owner',command->>'section',command->'doc',target,rev);
  elsif act='publish' then
    update wm_editor.items set live=draft,draft=null,version=version+1,changed=clock_timestamp(),published=now()
      where id=target and version=rev and draft is not null returning * into r;
  elsif act='withdraw' then
    update wm_editor.items set draft=coalesce(draft,live),live=null,version=version+1,changed=clock_timestamp(),published=null
      where id=target and version=rev and live is not null returning * into r;
  else raise exception 'Invalid action'; end if;
  if r.id is null then raise exception 'Reload revision' using errcode='40001'; end if;
  insert into wm_editor.events values(r.id,r.version,'owner',act,default,r.live);
  return jsonb_build_object('id',r.id,'version',r.version);
end $$;
revoke all on function public.wm_editor_desk from public,anon;
grant execute on function public.wm_editor_desk to authenticated;

create function public.wm_publications(section_key text,skip_rows int)
returns jsonb language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(x),'[]'::jsonb) from (
    select id,live as doc,published from wm_editor.items where section=section_key and live is not null
    order by published desc,id limit 10 offset greatest(0,skip_rows)) x
$$;
revoke all on function public.wm_publications from public,wm_azim_ahmed;
grant execute on function public.wm_publications to anon,authenticated;
