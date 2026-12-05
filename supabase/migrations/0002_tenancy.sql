-- 0002 — tenants, profiles, memberships.

create table public.tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  currency text not null default 'USD' check (currency in ('USD', 'INR')),
  plan text not null default 'free' check (plan in ('free', 'starter', 'growth', 'scale')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key,
  email text not null,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.memberships (
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (tenant_id, user_id)
);

create index memberships_user_idx on public.memberships (user_id);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  email text not null,
  role text not null default 'member' check (role in ('admin', 'member', 'viewer')),
  invited_by uuid references public.profiles (id) on delete set null,
  token_hash text not null,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create index invitations_tenant_idx on public.invitations (tenant_id);

-- Membership check used by every policy. SECURITY DEFINER so it can read
-- memberships without recursing into that table's own policy.
create or replace function app.is_member(target_tenant uuid) returns boolean
  language sql
  stable
  security definer
  set search_path = public, pg_temp
  as $body$
    select exists (
      select 1
      from public.memberships m
      where m.tenant_id = target_tenant
        and m.user_id = auth.uid()
    )
  $body$;

create or replace function app.touch_updated_at() returns trigger
  language plpgsql
  as $body$
  begin
    new.updated_at = now();
    return new;
  end
  $body$;

create trigger tenants_touch before update on public.tenants
  for each row execute function app.touch_updated_at();
create trigger profiles_touch before update on public.profiles
  for each row execute function app.touch_updated_at();
