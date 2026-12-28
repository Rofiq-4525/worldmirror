-- Disposable, empty local PostgreSQL only. Do not run on hosted Supabase.
create role authenticated; create role anon; create schema auth;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,raw_user_meta_data jsonb,raw_app_meta_data jsonb,banned_until timestamptz,deleted_at timestamptz);
create table auth.sessions(id uuid primary key,user_id uuid,not_after timestamptz);
create table auth.identities(user_id uuid,provider_id text,provider text,identity_data jsonb);
create table auth.mfa_amr_claims(session_id uuid,authentication_method text);
create function auth.jwt() returns jsonb language sql stable as $$select current_setting('request.jwt.claims',true)::jsonb$$;
create function auth.uid() returns uuid language sql stable as $$select (auth.jwt()->>'sub')::uuid$$;
