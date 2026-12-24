import path from "path";
import fs from "fs";
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { Pool } from "pg";
import { PGlite } from "@electric-sql/pglite";
import * as schema from "./schema";
import { BOOTSTRAP_SQL } from "./bootstrap";

export type AppDB = NodePgDatabase<typeof schema>;

declare global {
  // eslint-disable-next-line no-var
  var __shikshaHubDb: AppDB | undefined;
  // eslint-disable-next-line no-var
  var __shikshaHubDbInitPromise: Promise<AppDB> | undefined;
}

async function initDatabase(): Promise<AppDB> {
  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (databaseUrl) {
    const pool = new Pool({ connectionString: databaseUrl });
    const client = await pool.connect();
    try {
      await client.query(BOOTSTRAP_SQL);
    } finally {
      client.release();
    }
    const db = drizzlePg(pool, { schema });
    const { seedIfEmpty } = await import("./seed-data");
    await seedIfEmpty(db);
    return db;
  }

  // Zero-setup embedded real PostgreSQL via PGlite for local dev/preview
  const dataDir = path.join(process.cwd(), ".data", "pgdata");
  fs.mkdirSync(dataDir, { recursive: true });
  const pgLite = new PGlite(dataDir);
  await pgLite.waitReady;
  await pgLite.exec(BOOTSTRAP_SQL);
  const db = drizzlePglite(pgLite, { schema }) as unknown as AppDB;
  const { seedIfEmpty } = await import("./seed-data");
  await seedIfEmpty(db);
  return db;
}

export async function getDb(): Promise<AppDB> {
  if (globalThis.__shikshaHubDb) return globalThis.__shikshaHubDb;
  if (!globalThis.__shikshaHubDbInitPromise) {
    globalThis.__shikshaHubDbInitPromise = initDatabase().then((db) => {
      globalThis.__shikshaHubDb = db;
      return db;
    });
  }
  return globalThis.__shikshaHubDbInitPromise;
}
