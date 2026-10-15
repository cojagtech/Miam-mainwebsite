// Postgres connection pool (Supabase). Repositories use `db.query`; anything that must be
// all-or-nothing uses `db.transaction`.

import pg from "pg";
import { config } from "../config/env.js";
import { logger } from "../utils/logger.js";

// An `sslmode` in the URL would override the ssl option below, so it is dropped.
function connectionString(url) {
  const parsed = new URL(url);
  parsed.searchParams.delete("sslmode");
  return parsed.toString();
}

const pool = new pg.Pool({
  connectionString: connectionString(config.db.url),
  ssl: { rejectUnauthorized: false },
  max: 5,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
  application_name: "miam-admin",
});

// An idle client losing its connection (e.g. Supabase restarting) must not crash the process.
pool.on("error", (err) => logger.error({ err }, "Idle database client error"));

export const db = {
  query: (text, params) => pool.query(text, params),

  async transaction(work) {
    const client = await pool.connect();
    try {
      await client.query("begin");
      const result = await work(client);
      await client.query("commit");
      return result;
    } catch (err) {
      await client.query("rollback").catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  },

  close: () => pool.end(),
};
