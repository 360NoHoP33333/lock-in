/**
 * Real RLS tests, executed against a real Postgres.
 *
 * PGlite is Postgres compiled to WASM, so these run in CI and locally with no
 * Docker and no Supabase project. The policies, roles and functions under test
 * are the same SQL that runs in production.
 *
 * What this file cannot prove: behaviour through a connection pooler under
 * concurrency. That test runs in CI against a postgres:16 service (see
 * .github/workflows/ci.yml, job "rls-pooler").
 */
import { PGlite } from "@electric-sql/pglite";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

import { loadMigrations } from "../src/migrations.js";
import { TenantScopeError, withTenant, type SqlClient } from "../src/with-tenant.js";

const MIGRATIONS = join(process.cwd(), "..", "..", "supabase", "migrations");

const TENANT_A = "11111111-1111-1111-1111-111111111111";
const TENANT_B = "22222222-2222-2222-2222-222222222222";
const USER_A = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const USER_B = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
const OUTSIDER = "cccccccc-cccc-cccc-cccc-cccccccccccc";

let db: PGlite;

/** PGlite query() is structurally compatible with our SqlClient. */
const client = (): SqlClient => db as unknown as SqlClient;

async function asUser(userId: string): Promise<void> {
  await client().query("select set_config('request.jwt.claims', $1, true)", [
    JSON.stringify({ sub: userId }),
  ]);
}

/**
 * Scope a transaction the way the app does: claims + tenant + authenticated role.
 * `begin` comes first because SET LOCAL is only meaningful inside a transaction,
 * which is exactly the property the app's withTenant() relies on.
 */
async function scope(tenantId: string, userId: string): Promise<void> {
  await client().query("begin");
  await asUser(userId);
  await client().query("select set_config('app.tenant_id', $1, true)", [tenantId]);
  await client().query("set local role authenticated");
}

async function insertAnalysisAs(tenantId: string, label: string): Promise<string> {
  const result = await client().query<{ id: string }>(
    `insert into public.analyses
       (tenant_id, label, currency, billing_format, period_start, period_end, days_covered, total_cost_micros)
     values ($1, $2, 'USD', 'cur-2', '2026-01-01', '2026-01-31', 31, 1000000)
     returning id`,
    [tenantId, label],
  );
  return result.rows[0]!.id;
}

beforeAll(async () => {
  db = await PGlite.create();
  for (const migration of loadMigrations(MIGRATIONS)) {
    await db.exec(migration.sql);
  }

  await db.exec(`
    insert into public.profiles (id, email) values
      ('${USER_A}', 'a@example.com'),
      ('${USER_B}', 'b@example.com'),
      ('${OUTSIDER}', 'outsider@example.com');

    insert into public.tenants (id, name) values
      ('${TENANT_A}', 'Acme'),
      ('${TENANT_B}', 'Globex');

    insert into public.memberships (tenant_id, user_id, role) values
      ('${TENANT_A}', '${USER_A}', 'owner'),
      ('${TENANT_B}', '${USER_B}', 'owner');
  `);

  await insertAnalysisAs(TENANT_A, "Acme January");
  await insertAnalysisAs(TENANT_B, "Globex January");
});

describe("row level security", () => {
  it("returns only the current tenant's analyses", async () => {
    await scope(TENANT_A, USER_A);
    const rows = await client().query<{ label: string }>("select label from public.analyses");
    await client().query("commit");
    expect(rows.rows.map((row) => row.label)).toEqual(["Acme January"]);
  });

  it("returns nothing for the other tenant even with the right user", async () => {
    await scope(TENANT_B, USER_B);
    const rows = await client().query<{ label: string }>("select label from public.analyses");
    await client().query("commit");
    expect(rows.rows.map((row) => row.label)).toEqual(["Globex January"]);
  });

  it("returns nothing when the tenant setting is missing", async () => {
    await client().query("begin");
    await asUser(USER_A);
    await client().query("set local role authenticated");
    const rows = await client().query("select id from public.analyses");
    await client().query("commit");
    expect(rows.rows).toHaveLength(0);
  });

  it("blocks a write into another tenant", async () => {
    await scope(TENANT_B, USER_B);
    await expect(
      client().query(
        `insert into public.analyses
           (tenant_id, label, currency, billing_format, period_start, period_end, days_covered, total_cost_micros)
         values ('${TENANT_A}', 'Smuggled', 'USD', 'cur-2', '2026-02-01', '2026-02-28', 28, 1)`,
      ),
    ).rejects.toThrow(/row-level security/);
    await client().query("commit");
  });

  it("blocks a member of one tenant from reading a different tenant's rows", async () => {
    // User A is a real user, but scoped to tenant B where they are not a member.
    await scope(TENANT_B, USER_A);
    const rows = await client().query("select id from public.analyses");
    await client().query("commit");
    expect(rows.rows).toHaveLength(0);
  });

  it("hides tenants and memberships from an outsider", async () => {
    await scope(TENANT_A, OUTSIDER);
    const tenants = await client().query("select id from public.tenants");
    const memberships = await client().query("select user_id from public.memberships");
    await client().query("commit");
    expect(tenants.rows).toHaveLength(0);
    expect(memberships.rows).toHaveLength(0);
  });
});

describe("withTenant", () => {
  it("runs a scoped query and sees only that tenant", async () => {
    const rows = await withTenant(client(), TENANT_A, async (scoped) => {
      await asUser(USER_A);
      await scoped.query("set local role authenticated");
      return scoped.query<{ label: string }>("select label from public.analyses");
    });
    expect(rows.rows.map((row) => row.label)).toEqual(["Acme January"]);
  });

  it("discards the setting at commit so the next query is unscoped", async () => {
    await withTenant(client(), TENANT_A, async () => undefined);
    const after = await client().query<{ tenant: string | null }>(
      "select nullif(current_setting('app.tenant_id', true), '') as tenant",
    );
    expect(after.rows[0]!.tenant).toBeNull();
  });

  it("rolls back and leaves no scope behind when the body throws", async () => {
    await expect(
      withTenant(client(), TENANT_A, async () => {
        throw new Error("boom");
      }),
    ).rejects.toThrow("boom");

    const after = await client().query<{ tenant: string | null }>(
      "select nullif(current_setting('app.tenant_id', true), '') as tenant",
    );
    expect(after.rows[0]!.tenant).toBeNull();
  });

  it("refuses a non-UUID tenant id", async () => {
    await expect(withTenant(client(), "acme", async () => undefined)).rejects.toBeInstanceOf(
      TenantScopeError,
    );
  });

  it("refuses to run when set_config silently did not apply", async () => {
    // A client whose set_config is a no-op stands in for a broken pooler.
    const liar: SqlClient = {
      async query<T>(sql: string, params?: readonly unknown[]) {
        if (sql.startsWith("select set_config('app.tenant_id'")) {
          return { rows: [] as T[] };
        }
        return client().query<T>(sql, params);
      },
    };

    await expect(withTenant(liar, TENANT_A, async () => undefined)).rejects.toBeInstanceOf(
      TenantScopeError,
    );
  });
});

describe("ledger rules", () => {
  it("refuses to rewrite a finding estimate", async () => {
    const analysisId = await insertAnalysisAs(TENANT_A, "Immutable test");
    const finding = await client().query<{ id: string }>(
      `insert into public.findings
         (tenant_id, analysis_id, rule_id, rule_version, resource_key, service, usage_type,
          monthly_estimate_micros, confidence, confidence_rationale)
       values ($1, $2, 'ebs-gp2', 1, 'vol-1', 'EC2', 'EBS:VolumeUsage.gp2', 186400000, 'high', 'SKU visible')
       returning id`,
      [TENANT_A, analysisId],
    );

    await expect(
      client().query("update public.findings set monthly_estimate_micros = 999 where id = $1", [
        finding.rows[0]!.id,
      ]),
    ).rejects.toThrow(/immutable/);
  });

  it("keeps the audit log append-only for authenticated users", async () => {
    await client().query(
      `insert into public.audit_log (tenant_id, actor_id, action)
       values ($1, $2, 'analysis.created')`,
      [TENANT_A, USER_A],
    );

    await scope(TENANT_A, USER_A);
    await expect(client().query("update public.audit_log set action = 'tampered'")).rejects.toThrow(
      /permission denied|row-level security/,
    );
    await client().query("commit");
  });

  it("only exposes ready analyses through a share token", async () => {
    const draftId = await insertAnalysisAs(TENANT_A, "Not ready");
    await client().query("update public.analyses set share_token = 'tok-draft' where id = $1", [
      draftId,
    ]);

    const shared = await client().query<{ value: unknown }>(
      "select app.get_shared_analysis('tok-draft') as value",
    );
    expect(shared.rows[0]!.value).toBeNull();
  });
});
