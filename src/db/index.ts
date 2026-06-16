import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { Pool } from "pg";
import * as schema from "./schema";

export type DB = NodePgDatabase<typeof schema>;

// Local development runs on PGlite (embedded Postgres, zero install).
// Production points DATABASE_URL at a managed Postgres (e.g. Neon).
function createDb(): DB {
  const url = process.env.DATABASE_URL;
  if (url) {
    const pool = new Pool({ connectionString: url, max: 5 });
    return drizzlePg(pool, { schema });
  }
  // PGlite shares the same Postgres dialect, so the schema and queries are
  // identical; we cast to keep a single DB type across both drivers.
  return drizzlePglite({
    connection: { dataDir: "./.pglite" },
    schema,
  }) as unknown as DB;
}

const globalForDb = globalThis as unknown as { __lakepassDb?: DB };

export const db: DB = globalForDb.__lakepassDb ?? createDb();
globalForDb.__lakepassDb = db;

export * from "./schema";
