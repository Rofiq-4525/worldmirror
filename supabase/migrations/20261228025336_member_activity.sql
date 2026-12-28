-- Additive only. The existing member lookup enforces a live, confirmed session.
create table public.wm_catalog (
  id text primary key,
  kind text not null check (kind in ('cmPeople','cmTopics','cmSeed','wmBooks','wmCourses')),
  slot integer not null check (slot >= 0),
  content jsonb not null,
  unique(kind,slot)
);
create table public.wm_activity (
  owner_id uuid not null references public.wm_profiles(id) on delete cascade,
  section text not null check (section in ('community','reading','courses')),
  payload jsonb not null check (jsonb_typeof(payload)='object' and octet_length(payload::text)<=120000),
  version integer not null default 1,
  primary key(owner_id,section)
);
-- Shared profile information is opt-in. Never join the private account table for a feed.
create table public.wm_member_cards (
  owner_id uuid primary key references public.wm_profiles(id) on delete cascade,
  nickname text not null check (char_length(trim(nickname)) between 1 and 50),
  bio text not null default '' check (char_length(bio)<=240),
  interests text[] not null default '{}' check (cardinality(interests)<=6 and octet_length(interests::text)<=400),
  version integer not null default 1
);
create table public.wm_posts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.wm_profiles(id) on delete cascade,
  topic_id text not null references public.wm_catalog(id) check (topic_id like 'topic-%'),
  title text not null default '' check (char_length(title)<=160),
  body text not null check (char_length(trim(body)) between 1 and 12000),
  created_at timestamptz not null default now()
);
create table public.wm_comments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.wm_profiles(id) on delete cascade,
  post_id uuid references public.wm_posts(id) on delete cascade,
  seed_id text references public.wm_catalog(id) check (seed_id like 'post-%'),
  body text not null check (char_length(trim(body)) between 1 and 1600),
  created_at timestamptz not null default now(),
  check (num_nonnulls(post_id,seed_id)=1)
);
create index wm_posts_time on public.wm_posts(created_at desc,id);
create index wm_posts_owner on public.wm_posts(owner_id);
create index wm_posts_topic on public.wm_posts(topic_id);
create index wm_comments_post on public.wm_comments(post_id,created_at);
create index wm_comments_seed on public.wm_comments(seed_id,created_at);
create index wm_comments_owner on public.wm_comments(owner_id);
create index wm_comments_time on public.wm_comments(created_at,id);
create trigger activity_version before update on public.wm_activity for each row execute function wm_private.bump();
create trigger card_version before update on public.wm_member_cards for each row execute function wm_private.bump();

alter table public.wm_catalog enable row level security;
alter table public.wm_activity enable row level security;
alter table public.wm_member_cards enable row level security;
alter table public.wm_posts enable row level security;
alter table public.wm_comments enable row level security;
revoke all on public.wm_catalog, public.wm_activity, public.wm_member_cards, public.wm_posts, public.wm_comments from public, anon, authenticated;
grant select on public.wm_catalog, public.wm_activity, public.wm_member_cards, public.wm_posts, public.wm_comments to authenticated;
grant insert(owner_id,section,payload), update(payload) on public.wm_activity to authenticated;
grant insert(owner_id,nickname,bio,interests), update(nickname,bio,interests) on public.wm_member_cards to authenticated;
grant insert(owner_id,topic_id,title,body) on public.wm_posts to authenticated;
grant insert(owner_id,post_id,seed_id,body) on public.wm_comments to authenticated;

create policy catalog_read on public.wm_catalog for select to authenticated using ((select wm_private.current_member()) is not null);
create policy activity_owner on public.wm_activity for all to authenticated
  using (owner_id=(select wm_private.current_member())) with check (owner_id=(select wm_private.current_member()));
create policy cards_read on public.wm_member_cards for select to authenticated using ((select wm_private.current_member()) is not null);
create policy cards_insert on public.wm_member_cards for insert to authenticated with check (owner_id=(select wm_private.current_member()));
create policy cards_update on public.wm_member_cards for update to authenticated
  using (owner_id=(select wm_private.current_member())) with check (owner_id=(select wm_private.current_member()));
create policy posts_read on public.wm_posts for select to authenticated using ((select wm_private.current_member()) is not null);
create policy posts_insert on public.wm_posts for insert to authenticated with check (owner_id=(select wm_private.current_member()));
create policy comments_read on public.wm_comments for select to authenticated using ((select wm_private.current_member()) is not null);
create policy comments_insert on public.wm_comments for insert to authenticated with check (owner_id=(select wm_private.current_member()));
