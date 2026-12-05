-- 0001 — extensions, roles, and a local stand-in for Supabase's auth.uid().
-- On Supabase this is a no-op: the auth schema and the authenticated/anon roles
-- already exist. Locally (and in CI on PGlite) it creates them so the RLS tests
-- exercise the same policies the hosted database uses.

-- gen_random_uuid() is built into Postgres 13+, so pgcrypto is a convenience,
-- not a requirement. PGlite (CI) does not ship the extension; Supabase does.
do $$
begin
  begin
    create extension if not exists pgcrypto;
  exception when others then
    raise notice 'pgcrypto unavailable; using built-in gen_random_uuid()';
  end;
end
$$;

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
end
$$;

create schema if not exists auth;

do $$
begin
  if not exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'auth' and p.proname = 'uid'
  ) then
    create function auth.uid() returns uuid
      language sql
      stable
      as $body$
        select ((nullif(current_setting('request.jwt.claims', true), '')::jsonb) ->> 'sub')::uuid
      $body$;
  end if;
end
$$;

create schema if not exists app;

-- The tenant for the current transaction. Set only by withTenant(), always with
-- is_local = true, so it cannot survive into the next checkout from the pool.
create or replace function app.current_tenant() returns uuid
  language sql
  stable
  as $body$
    select nullif(current_setting('app.tenant_id', true), '')::uuid
  $body$;

comment on function app.current_tenant() is
  'Transaction-local tenant id. Empty when a query runs outside withTenant(), which is a bug, not a default.';
