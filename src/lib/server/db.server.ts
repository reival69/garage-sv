// Garage — PostgreSQL access (server only).
//
// Domain data keeps the same shape it had in localStorage: one JSON document per
// entity, grouped by tenant and collection. The browser still works with plain
// arrays through src/lib/db; this module is where those documents really live.
import process from "node:process";
import postgres from "postgres";

export const GLOBAL_TENANT = "global";

export interface DocRow {
  t: string; // tenant id, or "global"
  c: string; // collection
  id: string;
  data: Record<string, unknown>;
}

let client: ReturnType<typeof postgres> | null = null;
let schemaReady: Promise<void> | null = null;

function connect() {
  if (!client) {
    // Supabase's Vercel integration sets POSTGRES_URL (transaction pooler)
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!url) throw new Error("DATABASE_URL är inte konfigurerad");
    client = postgres(cleanUrl(url), {
      // Vercel runs many small instances, each with its own connections
      max: process.env.VERCEL ? 3 : 10,
      idle_timeout: 20,
      // The transaction pooler does not support prepared statements
      prepare: !/pooler\.|:6543\b/.test(url),
      onnotice: () => {},
    });
  }
  return client;
}

/** Removes parameters meant for other drivers, which Postgres would reject. */
export function cleanUrl(url: string) {
  const parsed = new URL(url);
  for (const name of ["supa", "pgbouncer", "workaround", "connection_limit"]) {
    parsed.searchParams.delete(name);
  }
  return parsed.toString();
}

/** Database client with the schema guaranteed to exist. */
export async function db() {
  const sql = connect();
  schemaReady ??= ensureSchema(sql).catch((err) => {
    schemaReady = null;
    throw err;
  });
  await schemaReady;
  return sql;
}

async function ensureSchema(sql: ReturnType<typeof postgres>) {
  // password_links is the newest table: when it exists, there is nothing to create.
  // Point this check at the latest addition when the schema grows.
  const [{ ready }] = await sql<{ ready: boolean }[]>`
    select to_regclass('password_links') is not null as ready`;
  if (!ready) await createTables(sql);
  await seedPlans(sql);
}

async function createTables(sql: ReturnType<typeof postgres>) {
  await sql.unsafe(`
    create table if not exists docs (
      tenant_id  text not null,
      collection text not null,
      id         text not null,
      data       jsonb not null,
      updated_at timestamptz not null default now(),
      primary key (tenant_id, collection, id)
    );
    create index if not exists docs_access_code_idx
      on docs (collection, (upper(data->>'accessCode')))
      where collection in ('workorders', 'vehicles');
    create index if not exists docs_user_email_idx
      on docs ((lower(data->>'email')))
      where tenant_id = 'global' and collection = 'users';

    create table if not exists credentials (
      user_id       text primary key,
      password_hash text not null,
      updated_at    timestamptz not null default now()
    );

    create table if not exists sessions (
      token_hash      text primary key,
      user_id         text not null,
      impersonator_id text,
      created_at      timestamptz not null default now(),
      expires_at      timestamptz not null
    );
    create index if not exists sessions_user_idx on sessions (user_id);

    -- Failed logins, codes and forms per address, shared by every server instance
    create table if not exists rate_limits (
      key      text primary key,
      count    integer not null,
      reset_at timestamptz not null
    );

    -- One-time links to choose a password (/aktivera/:token)
    create table if not exists password_links (
      token_hash text primary key,
      user_id    text not null,
      expires_at timestamptz not null
    );

    -- Supabase publishes tables through its own API: without policies nobody gets in there.
    -- The app connects as the owner of the tables, which is not affected.
    alter table docs enable row level security;
    alter table credentials enable row level security;
    alter table sessions enable row level security;
    alter table rate_limits enable row level security;
    alter table password_links enable row level security;
  `);
}

async function seedPlans(sql: ReturnType<typeof postgres>) {
  // A new installation starts with the three subscription plans
  const [{ count }] = await sql<{ count: number }[]>`
    select count(*)::int as count from docs where tenant_id = ${GLOBAL_TENANT} and collection = 'plans'`;
  if (count === 0) {
    const { PLANS } = await import("@/lib/db/seed");
    for (const plan of PLANS) {
      await sql`
        insert into docs (tenant_id, collection, id, data)
        values (${GLOBAL_TENANT}, 'plans', ${plan.id}, ${sql.json(plan as never)})
        on conflict do nothing`;
    }
  }
}

/** Rows selected as (tenant_id, collection, id, data) → documents. */
export function rowsToDocs(rows: readonly Record<string, unknown>[]): DocRow[] {
  return rows.map((r) => ({
    t: r.tenant_id as string,
    c: r.collection as string,
    id: r.id as string,
    data: r.data as Record<string, unknown>,
  }));
}
