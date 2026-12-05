/**
 * The only exported way to touch tenant data.
 *
 * Everything here exists to make one failure impossible: a query that reaches
 * a tenant table without a tenant scope. RLS is the enforcement; this is the
 * ergonomics that keep RLS true.
 */

export interface QueryResult<T> {
  rows: T[];
}

export interface SqlClient {
  query<T = Record<string, unknown>>(sql: string, params?: readonly unknown[]): Promise<QueryResult<T>>;
}

export class TenantScopeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TenantScopeError";
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function assertTenantId(tenantId: string): void {
  if (!UUID.test(tenantId)) {
    throw new TenantScopeError("withTenant needs a UUID tenant id, not a claim or a slug.");
  }
}

/**
 * Runs `fn` inside a transaction whose `app.tenant_id` is set with SET LOCAL.
 * Transaction-local is the whole point: on a pooled connection the setting is
 * discarded at commit, so the next borrower cannot inherit it.
 */
export async function withTenant<T>(
  client: SqlClient,
  tenantId: string,
  fn: (scoped: SqlClient) => Promise<T>,
): Promise<T> {
  assertTenantId(tenantId);

  await client.query("begin");
  try {
    await client.query("select set_config('app.tenant_id', $1, true)", [tenantId]);

    const check = await client.query<{ tenant: string | null }>(
      "select nullif(current_setting('app.tenant_id', true), '') as tenant",
    );
    if (!check.rows[0]?.tenant) {
      throw new TenantScopeError(
        "app.tenant_id did not stick. Refusing to run an unscoped query.",
      );
    }

    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  }
}

/**
 * Assert-at-the-boundary helper for code that receives a client from elsewhere.
 * Throws instead of quietly returning zero rows, because "no rows" and "wrong
 * tenant" look identical in a log.
 */
export async function assertScoped(client: SqlClient): Promise<void> {
  const result = await client.query<{ tenant: string | null }>(
    "select nullif(current_setting('app.tenant_id', true), '') as tenant",
  );
  if (!result.rows[0]?.tenant) {
    throw new TenantScopeError("Query ran outside withTenant().");
  }
}
