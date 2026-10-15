// Applies the SQL files in admin-panel/database/migrations in name order, each in its own
// transaction, and records them in miam_admin.schema_migrations. A checksum catches files
// that were edited after being applied.

import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { config } from "../config/env.js";
import { db } from "../providers/database.provider.js";
import { migrationsRepository } from "../repositories/migrations.repository.js";

const FILE_PATTERN = /^\d{4}_[\w-]+\.sql$/;

async function readMigrationFiles() {
  const names = (await fs.readdir(config.paths.migrations)).filter((n) => FILE_PATTERN.test(n)).sort();
  return Promise.all(
    names.map(async (name) => {
      const sql = await fs.readFile(path.join(config.paths.migrations, name), "utf8");
      return {
        version: name.replace(/\.sql$/, ""),
        sql,
        checksum: createHash("sha256").update(sql.replace(/\r\n/g, "\n")).digest("hex"),
      };
    }),
  );
}

export const migrationService = {
  // [{ version, state: "applied" | "pending" | "changed" }]
  async status() {
    const files = await readMigrationFiles();
    const applied = (await migrationsRepository.applied()) ?? new Map();
    return files.map(({ version, checksum }) => ({
      version,
      state: !applied.has(version) ? "pending" : applied.get(version) === checksum ? "applied" : "changed",
    }));
  },

  // Runs every pending file; returns the versions applied.
  async migrate({ onApply } = {}) {
    await migrationsRepository.ensureTable();
    const applied = await migrationsRepository.applied();
    const files = await readMigrationFiles();

    const changed = files.filter((f) => applied.has(f.version) && applied.get(f.version) !== f.checksum);
    if (changed.length) {
      throw new Error(
        `These migrations were edited after being applied: ${changed.map((f) => f.version).join(", ")}. ` +
          "Put changes in a new migration file instead.",
      );
    }

    const done = [];
    for (const file of files.filter((f) => !applied.has(f.version))) {
      await db.transaction(async (client) => {
        await client.query(file.sql);
        await migrationsRepository.record(client, file.version, file.checksum);
      });
      onApply?.(file.version);
      done.push(file.version);
    }
    return done;
  },
};
