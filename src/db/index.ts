import { drizzle } from "drizzle-orm/node-postgres";
import { Pool, type PoolConfig } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

// Hosting gratis seperti Neon / Supabase mewajibkan koneksi SSL.
// Otomatis aktifkan SSL jika URL mengandung sslmode=require
// atau host-nya Neon / Supabase, agar bisa deploy tanpa ubah kode.
const needsSsl =
  databaseUrl.includes("sslmode=require") ||
  databaseUrl.includes("neon.tech") ||
  databaseUrl.includes("supabase.co") ||
  process.env.PGSSLMODE === "require";

const poolConfig: PoolConfig = {
  connectionString: databaseUrl,
  // Batasi koneksi agar hemat di free-tier serverless (Vercel + Neon)
  max: Number(process.env.PGPOOL_MAX ?? 5),
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
  ...(needsSsl ? { ssl: { rejectUnauthorized: false } } : {}),
};

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool = globalForDb.__arenaNextJsPostgresqlPool ?? new Pool(poolConfig);

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);
