-- The parts of a Supabase database that the migrations rely on, for running them on plain Postgres (no Docker).
-- Roles and ownership copy Supabase: `postgres` runs the migrations and is NOT a superuser.
-- Roles belong to the whole server, so on one that stays (npm run laragon) they can be there already.
do $$ begin
  if not exists (select from pg_roles where rolname = 'postgres') then create role postgres login password 'postgres' createdb createrole bypassrls; end if;
  if not exists (select from pg_roles where rolname = 'anon') then create role anon nologin noinherit; end if;
  if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated nologin noinherit; end if;
  if not exists (select from pg_roles where rolname = 'service_role') then create role service_role nologin noinherit bypassrls; end if;
  if not exists (select from pg_roles where rolname = 'authenticator') then create role authenticator login password 'postgres' noinherit; end if;
end $$;
grant anon, authenticated, service_role to authenticator, postgres;

alter schema public owner to postgres;
grant usage on schema public to anon, authenticated, service_role;
grant create on database postgres to postgres;

create schema auth;
-- password (a hash) and banned are only for the demo's own sign-in, tests/demo/server.ts.
create table auth.users (id uuid primary key default gen_random_uuid(), phone text unique, email text unique, password text, banned boolean not null default false);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid
$$;
grant usage on schema auth to anon, authenticated, service_role, postgres;
grant all on auth.users to postgres;

create schema storage;
create table storage.buckets (id text primary key, name text not null, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (name text primary key, type text not null, body bytea not null); -- the demo keeps the photos themselves here
grant usage on schema storage to postgres;
grant select, insert, update on storage.buckets, storage.objects to postgres;

create publication supabase_realtime;
alter publication supabase_realtime owner to postgres;
