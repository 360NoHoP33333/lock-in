-- 0004 — findings and the ledger.
-- The estimate is immutable once written; every transition appends an event.

create table public.findings (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  analysis_id uuid not null references public.analyses (id) on delete cascade,
  rule_id text not null,
  rule_version integer not null,
  resource_key text not null,
  service text not null,
  usage_type text not null,
  region text,
  monthly_estimate_micros bigint not null check (monthly_estimate_micros >= 0),
  confidence text not null check (confidence in ('high', 'medium', 'low')),
  confidence_rationale text not null,
  status text not null default 'found'
    check (status in ('found', 'accepted', 'implemented', 'awaiting-proof', 'verified', 'rejected')),
  owner_id uuid references public.profiles (id) on delete set null,
  baseline jsonb,
  evidence jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index findings_analysis_idx on public.findings (analysis_id, status);
create index findings_tenant_status_idx on public.findings (tenant_id, status);

create table public.finding_events (
  id bigserial primary key,
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  finding_id uuid not null references public.findings (id) on delete cascade,
  from_status text,
  to_status text not null,
  reason text,
  actor_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index finding_events_finding_idx on public.finding_events (finding_id, created_at);

create trigger findings_touch before update on public.findings
  for each row execute function app.touch_updated_at();

-- An estimate can never be rewritten after creation. Recomputing a rule produces
-- a new finding row; the ledger keeps the history.
create or replace function app.findings_estimate_immutable() returns trigger
  language plpgsql
  as $body$
  begin
    if new.monthly_estimate_micros <> old.monthly_estimate_micros
       or new.rule_id <> old.rule_id
       or new.analysis_id <> old.analysis_id then
      raise exception 'A finding estimate is immutable; open a new finding instead.';
    end if;
    return new;
  end
  $body$;

create trigger findings_estimate_guard before update on public.findings
  for each row execute function app.findings_estimate_immutable();

create table public.audit_log (
  id bigserial primary key,
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  subject text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_log_tenant_idx on public.audit_log (tenant_id, created_at desc);

-- Append-only. No update or delete policy exists, and the grant is narrowed.
revoke all on public.audit_log from authenticated;
grant select, insert on public.audit_log to authenticated;
