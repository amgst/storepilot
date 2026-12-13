import fs from "node:fs";
import { env } from "./env.js";

type Row = Record<string, unknown>;
export type Db = { query<T = Row>(sql: string, params?: unknown[]): Promise<T[]> };

const MIGRATIONS = [
  `create table if not exists users (
     id text primary key,
     email text not null unique,
     name text not null,
     password_hash text not null,
     created_at timestamptz not null default now()
   )`,
  `create table if not exists sessions (
     token_hash text primary key,
     user_id text not null references users(id) on delete cascade,
     expires_at timestamptz not null
   )`,
  `create table if not exists drafts (
     user_id text primary key references users(id) on delete cascade,
     data jsonb not null,
     updated_at timestamptz not null default now()
   )`,
  `create table if not exists shopify_states (
     state text primary key,
     user_id text not null references users(id) on delete cascade,
     shop text not null,
     created_at timestamptz not null default now()
   )`,
  `create table if not exists shopify_connections (
     user_id text primary key references users(id) on delete cascade,
     shop text not null,
     token_enc text not null,
     scope text not null,
     connected_at timestamptz not null default now()
   )`,
  `create table if not exists published_products (
     user_id text not null references users(id) on delete cascade,
     shop text not null,
     product_key text not null,
     shopify_product_id text not null,
     created_at timestamptz not null default now(),
     primary key (user_id, shop, product_key)
   )`,
  `create table if not exists store_requests (
     id text primary key,
     user_id text not null references users(id) on delete cascade,
     status text not null default 'new',
     contact text not null default '',
     note text not null default '',
     draft jsonb not null,
     shop text,
     message text not null default '',
     created_at timestamptz not null default now(),
     updated_at timestamptz not null default now()
   )`,
  // At most one open request per user.
  `create unique index if not exists store_requests_one_open on store_requests(user_id) where status in ('new', 'building', 'transfer_sent')`,
  `create index if not exists sessions_user_idx on sessions(user_id)`,
  `create index if not exists shopify_connections_shop_idx on shopify_connections(shop)`,
];

async function createDb(): Promise<Db> {
  if (env.DATABASE_URL) {
    const { default: pg } = await import("pg");
    const pool = new pg.Pool({
      connectionString: env.DATABASE_URL,
      // Hosted Postgres (Supabase etc.) requires TLS.
      ssl: /localhost|127\.0\.0\.1/.test(env.DATABASE_URL) ? undefined : { rejectUnauthorized: false },
      // Vercel runs many short-lived copies of the server, so keep each one's pool small.
      max: process.env.VERCEL ? 3 : 10,
    });
    return { query: async (sql, params = []) => (await pool.query(sql, params)).rows };
  }
  // Vercel's disk is read-only and wiped between requests: an embedded database would lose everything.
  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL is required on Vercel. Add a hosted Postgres (Neon or Supabase) in the Vercel project's Environment Variables.");
  }
  // Zero-setup local database: embedded Postgres (PGlite) stored on disk.
  const { PGlite } = await import("@electric-sql/pglite");
  if (env.PGLITE_DIR !== "memory://") fs.mkdirSync(env.PGLITE_DIR, { recursive: true });
  const lite = new PGlite(env.PGLITE_DIR);
  return { query: async (sql, params = []) => (await lite.query(sql, params)).rows as never };
}

export const db: Db = await createDb();
for (const m of MIGRATIONS) await db.query(m);
