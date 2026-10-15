import { db } from "../providers/database.provider.js";
import { migrationService } from "../services/migration.service.js";
import { logger } from "../utils/logger.js";

// Fails fast if the database can't be reached, and refuses to start with pending or
// edited migrations, so the code never runs against a schema it doesn't expect.
export async function dbLoader() {
  try {
    await db.query("select 1");
  } catch (err) {
    throw new Error(`Cannot connect to the database (check DATABASE_URL): ${err.message}`);
  }

  const status = await migrationService.status();
  const pending = status.filter((m) => m.state === "pending").map((m) => m.version);
  const changed = status.filter((m) => m.state === "changed").map((m) => m.version);

  if (changed.length) throw new Error(`Migrations edited after being applied: ${changed.join(", ")}`);
  if (pending.length) {
    throw new Error(`Database has pending migrations (${pending.join(", ")}). Run: npm run db:migrate`);
  }
  logger.info(`Database connected, schema up to date (${status.length} migration${status.length === 1 ? "" : "s"})`);
}
