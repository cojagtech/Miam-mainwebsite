// miam_admin.schema_migrations — which files from admin-panel/database/migrations have run.

import { db } from "../providers/database.provider.js";

export const migrationsRepository = {
  // Creates the schema and the tracking table if they don't exist yet (first run).
  async ensureTable(client = db) {
    await client.query(`create schema if not exists miam_admin`);
    await client.query(
      `create table if not exists miam_admin.schema_migrations (
         version    text        primary key,
         checksum   text        not null,
         applied_at timestamptz not null default now()
       )`,
    );
    await client.query(`alter table miam_admin.schema_migrations enable row level security`);
  },

  // Returns Map(version -> checksum), or null if the tracking table doesn't exist yet.
  async applied() {
    const { rows: exists } = await db.query(`select to_regclass('miam_admin.schema_migrations') as t`);
    if (!exists[0].t) return null;
    const { rows } = await db.query(`select version, checksum from miam_admin.schema_migrations order by version`);
    return new Map(rows.map((r) => [r.version, r.checksum]));
  },

  async record(client, version, checksum) {
    await client.query(`insert into miam_admin.schema_migrations (version, checksum) values ($1, $2)`, [
      version,
      checksum,
    ]);
  },
};
