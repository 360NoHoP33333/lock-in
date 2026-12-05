-- 0005 — row level security.
--
-- Two independent conditions on every tenant row:
--   1. tenant_id = app.current_tenant()   — the transaction is scoped
--   2. app.is_member(tenant_id)           — the session user belongs to it
-- Either one alone would be enough most days; together they mean a leaked
-- tenant setting on a pooled connection still returns nothing.

alter table public.tenants enable row level security;
alter table public.profiles enable row level security;
alter table public.memberships enable row level security;
alter table public.invitations enable row level security;
alter table public.analyses enable row level security;
alter table public.uploads enable row level security;
alter table public.findings enable row level security;
alter table public.finding_events enable row level security;
alter table public.audit_log enable row level security;

alter table public.tenants force row level security;
alter table public.memberships force row level security;
alter table public.analyses force row level security;
alter table public.uploads force row level security;
alter table public.findings force row level security;
alter table public.finding_events force row level security;
alter table public.audit_log force row level security;

create policy tenants_isolation on public.tenants
  for all to authenticated
  using (id = app.current_tenant() and app.is_member(id))
  with check (id = app.current_tenant() and app.is_member(id));

create policy profiles_self on public.profiles
  for select to authenticated
  using (id = auth.uid());

create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy memberships_isolation on public.memberships
  for all to authenticated
  using (tenant_id = app.current_tenant() and app.is_member(tenant_id))
  with check (tenant_id = app.current_tenant() and app.is_member(tenant_id));

create policy invitations_isolation on public.invitations
  for all to authenticated
  using (tenant_id = app.current_tenant() and app.is_member(tenant_id))
  with check (tenant_id = app.current_tenant() and app.is_member(tenant_id));

create policy analyses_isolation on public.analyses
  for all to authenticated
  using (tenant_id = app.current_tenant() and app.is_member(tenant_id))
  with check (tenant_id = app.current_tenant() and app.is_member(tenant_id));

create policy uploads_isolation on public.uploads
  for all to authenticated
  using (tenant_id = app.current_tenant() and app.is_member(tenant_id))
  with check (tenant_id = app.current_tenant() and app.is_member(tenant_id));

create policy findings_isolation on public.findings
  for all to authenticated
  using (tenant_id = app.current_tenant() and app.is_member(tenant_id))
  with check (tenant_id = app.current_tenant() and app.is_member(tenant_id));

create policy finding_events_isolation on public.finding_events
  for all to authenticated
  using (tenant_id = app.current_tenant() and app.is_member(tenant_id))
  with check (tenant_id = app.current_tenant() and app.is_member(tenant_id));

create policy audit_log_isolation on public.audit_log
  for select to authenticated
  using (tenant_id = app.current_tenant() and app.is_member(tenant_id));

create policy audit_log_insert on public.audit_log
  for insert to authenticated
  with check (tenant_id = app.current_tenant() and app.is_member(tenant_id));

-- Public share links read a narrow projection through this function, never the
-- tables. SECURITY DEFINER is deliberate and the return shape is fixed.
create or replace function app.get_shared_analysis(token text)
  returns jsonb
  language sql
  stable
  security definer
  set search_path = public, pg_temp
  as $body$
    select jsonb_build_object(
      'label', a.label,
      'currency', a.currency,
      'period_start', a.period_start,
      'period_end', a.period_end,
      'days_covered', a.days_covered,
      'total_cost_micros', a.total_cost_micros::text,
      'findings', coalesce(
        (
          select jsonb_agg(
            jsonb_build_object(
              'rule_id', f.rule_id,
              'resource_key', f.resource_key,
              'service', f.service,
              'monthly_estimate_micros', f.monthly_estimate_micros::text,
              'confidence', f.confidence,
              'status', f.status,
              'evidence', f.evidence
            )
            order by f.monthly_estimate_micros desc
          )
          from public.findings f
          where f.analysis_id = a.id
        ),
        '[]'::jsonb
      )
    )
    from public.analyses a
    where a.share_token = token
      and a.status = 'ready'
  $body$;

grant execute on function app.get_shared_analysis(text) to anon, authenticated;

-- ------------------------------------------------------------------ grants
grant usage on schema public, app to authenticated;
grant select, insert, update, delete on
  public.tenants,
  public.profiles,
  public.memberships,
  public.invitations,
  public.analyses,
  public.uploads,
  public.findings,
  public.finding_events
  to authenticated;
grant usage, select on all sequences in schema public to authenticated;
