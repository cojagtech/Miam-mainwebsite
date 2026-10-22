import { db } from "../providers/database.provider.js";
import { migrationService } from "../services/migration.service.js";
import { logger } from "../utils/logger.js";

const CONNECT_ATTEMPTS = 4;
const RETRY_DELAY_MS = 3000;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Retries a few times (the Supabase pooler occasionally times out a first connection),
// then fails. Also refuses to start with pending or edited migrations, so the code never
// runs against a schema it doesn't expect.
export async function dbLoader() {
  for (let attempt = 1; ; attempt++) {
    try {
      await db.query("select 1");
      break;
    } catch (err) {
      if (attempt === CONNECT_ATTEMPTS) {
        throw new Error(`Cannot connect to the database (check DATABASE_URL): ${err.message}`);
      }
      logger.warn(`Database not reachable (${err.message}); retrying ${attempt}/${CONNECT_ATTEMPTS - 1}…`);
      await wait(RETRY_DELAY_MS);
    }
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
