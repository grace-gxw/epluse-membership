-- The parts of a Supabase database that the migrations rely on, for running them on plain Postgres (no Docker).
-- Roles and ownership copy Supabase: `postgres` runs the migrations and is NOT a superuser.
create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;
create role postgres login password 'postgres' createdb createrole bypassrls;
create role authenticator login password 'postgres' noinherit;
grant anon, authenticated, service_role to authenticator, postgres;

alter schema public owner to postgres;
grant usage on schema public to anon, authenticated, service_role;
grant create on database postgres to postgres;

create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), phone text unique, email text unique);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid
$$;
grant usage on schema auth to anon, authenticated, service_role, postgres;
grant all on auth.users to postgres;

create schema storage;
create table storage.buckets (id text primary key, name text not null, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
grant usage on schema storage to postgres;
grant select, insert, update on storage.buckets to postgres;

create publication supabase_realtime;
alter publication supabase_realtime owner to postgres;
