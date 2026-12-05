-- 0003 — analyses and the aggregate bundles that back them.
-- There is no raw-file table: the CSV never reaches the server. What is stored
-- here is what the browser computed, and it is re-verified on arrival.

create table public.analyses (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  created_by uuid references public.profiles (id) on delete set null,
  label text not null default 'Untitled analysis' check (length(label) between 1 and 160),
  status text not null default 'draft' check (status in ('draft', 'ready', 'untrusted', 'archived')),
  currency text not null check (currency in ('USD', 'INR')),
  billing_format text not null check (billing_format in ('cur-legacy', 'cur-2', 'ce-export')),
  period_start date not null,
  period_end date not null,
  days_covered integer not null check (days_covered between 1 and 400),
  total_cost_micros bigint not null check (total_cost_micros >= -1000000000000000),
  share_token text unique,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint analyses_period_order check (period_end >= period_start)
);

create index analyses_tenant_created_idx on public.analyses (tenant_id, created_at desc);

create table public.uploads (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  analysis_id uuid not null references public.analyses (id) on delete cascade,
  file_sha256 text not null check (length(file_sha256) = 64),
  row_count integer not null check (row_count > 0),
  parser_version text not null,
  engine_version text not null,
  /** jsonb, gzipped at the edge; money stays a decimal string inside. */
  meta jsonb not null,
  daily_rollups jsonb not null,
  series jsonb not null,
  evidence jsonb not null,
  truncated jsonb not null default '{}'::jsonb,
  reconciled boolean not null default false,
  reconciliation_percent numeric(6, 4),
  created_at timestamptz not null default now()
);

create index uploads_analysis_idx on public.uploads (analysis_id, created_at desc);
create unique index uploads_one_per_file_idx on public.uploads (analysis_id, file_sha256);

create trigger analyses_touch before update on public.analyses
  for each row execute function app.touch_updated_at();
