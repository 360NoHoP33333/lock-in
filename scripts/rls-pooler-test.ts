/**
 * The RLS test PGlite cannot do: 50 concurrent tenant-scoped queries through a
 * real connection pool, asserting zero leakage.
 *
 * CI runs this against postgres:16 (job "rls-pooler"). Locally it skips unless
 * RLS_TEST_DATABASE_URL is set:
 *
 *   docker run --rm -e POSTGRES_PASSWORD=pg -p 5432:5432 postgres:16
 *   RLS_TEST_DATABASE_URL=postgres://postgres:pg@localhost:5432/postgres pnpm db:pooler
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Pool, type PoolClient } from "pg";

import { assertScoped, withTenant, type SqlClient } from "../packages/db/src/with-tenant";

const URL = process.env.RLS_TEST_DATABASE_URL;
const MIGRATIONS = join(process.cwd(), "supabase", "migrations");

const TENANTS = [
  { id: "11111111-1111-1111-1111-111111111111", user: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", label: "acme" },
  { id: "22222222-2222-2222-2222-222222222222", user: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", label: "globex" },
] as const;

function adapter(client: PoolClient): SqlClient {
  return {
    async query<T>(sql: string, params?: readonly unknown[]) {
      const result = await client.query(sql, params as unknown[] | undefined);
      return { rows: result.rows as T[] };
    },
  };
}

async function main(): Promise<void> {
  if (!URL) {
    console.warn("SKIPPED: set RLS_TEST_DATABASE_URL to run the pooler concurrency test.");
    return;
  }

  const pool = new Pool({ connectionString: URL, max: 8 });

  const setup = await pool.connect();
  try {
    for (const file of readdirSync(MIGRATIONS).sort()) {
      await setup.query(readFileSync(join(MIGRATIONS, file), "utf8"));
    }

    for (const tenant of TENANTS) {
      await setup.query("insert into public.profiles (id, email) values ($1, $2) on conflict do nothing", [
        tenant.user,
        `${tenant.label}@example.com`,
      ]);
      await setup.query("insert into public.tenants (id, name) values ($1, $2) on conflict do nothing", [
        tenant.id,
        tenant.label,
      ]);
      await setup.query(
        "insert into public.memberships (tenant_id, user_id, role) values ($1, $2, 'owner') on conflict do nothing",
        [tenant.id, tenant.user],
      );
      await setup.query(
        `insert into public.analyses (tenant_id, label, currency, billing_format, period_start, period_end, days_covered, total_cost_micros)
         values ($1, $2, 'USD', 'cur-2', '2026-01-01', '2026-01-31', 31, 1000000)
         on conflict do nothing`,
        [tenant.id, `${tenant.label} january`],
      );
    }
  } finally {
    setup.release();
  }

  const results = await Promise.all(
    Array.from({ length: 50 }, async (_, index) => {
      const tenant = TENANTS[index % TENANTS.length]!;
      const client = await pool.connect();
      try {
        const scoped = adapter(client);
        const rows = await withTenant(scoped, tenant.id, async (tx) => {
          await tx.query("select set_config('request.jwt.claims', $1, true)", [
            JSON.stringify({ sub: tenant.user }),
          ]);
          await tx.query("set local role authenticated");
          return tx.query<{ label: string }>("select label from public.analyses");
        });
        return { tenant: tenant.label, labels: rows.rows.map((row) => row.label) };
      } finally {
        client.release();
      }
    }),
  );

  let failures = 0;
  for (const [index, result] of results.entries()) {
    const expected = `${TENANTS[index % TENANTS.length]!.label} january`;
    const leaked = result.labels.some((label) => !label.startsWith(result.tenant));
    if (result.labels.length !== 1 || leaked || result.labels[0] !== expected) {
      failures += 1;
      console.error(`LEAK at query ${index}: ${result.tenant} saw ${JSON.stringify(result.labels)}`);
    }
  }

  // A real Postgres connection must also reject an unscoped assertion.
  const fresh = await pool.connect();
  try {
    await fresh.query("begin");
    await fresh.query("set local role authenticated");
    const unscoped = await fresh.query("select id from public.analyses");
    if (unscoped.rowCount !== 0) {
      failures += 1;
      console.error(`LEAK: unscoped connection saw ${unscoped.rowCount} rows`);
    }
    await fresh.query("commit");

    let assertedUnscoped = false;
    try {
      await assertScoped(adapter(fresh));
    } catch {
      assertedUnscoped = true;
    }
    if (!assertedUnscoped) {
      failures += 1;
      console.error("FAIL: assertScoped accepted a connection outside withTenant");
    }

    const realClient = adapter(fresh);
    const noOpTenantSetting: SqlClient = {
      async query<T>(sql: string, params?: readonly unknown[]) {
        if (sql.includes("set_config('app.tenant_id'")) return { rows: [] as T[] };
        return realClient.query<T>(sql, params);
      },
    };
    let withTenantRejected = false;
    try {
      await withTenant(noOpTenantSetting, TENANTS[0].id, async () => undefined);
    } catch {
      withTenantRejected = true;
    }
    if (!withTenantRejected) {
      failures += 1;
      console.error("FAIL: withTenant accepted a no-op set_config on a real Postgres connection");
    }
  } finally {
    fresh.release();
  }

  await pool.end();

  if (failures > 0) {
    console.error(`\n${failures} isolation failure(s) across 50 pooled queries.`);
    process.exit(1);
  }
  console.log("RLS under a real pool: 50 concurrent scoped queries, 1 unscoped probe, zero leaks.");
}

void main().catch((error) => {
  console.error(error);
  process.exit(1);
});
