// npm run db:migrate   — apply pending files from admin-panel/database/migrations
// npm run db:status    — list each migration as applied / pending / changed

import { db } from "../src/providers/database.provider.js";
import { migrationService } from "../src/services/migration.service.js";

const statusOnly = process.argv.includes("--status");

try {
  if (statusOnly) {
    const status = await migrationService.status();
    if (!status.length) console.log("No migration files found.");
    for (const m of status) console.log(`${m.state.padEnd(8)} ${m.version}`);
  } else {
    const applied = await migrationService.migrate({ onApply: (v) => console.log(`applied  ${v}`) });
    console.log(applied.length ? `Done: ${applied.length} migration(s) applied.` : "Database is already up to date.");
  }
} catch (err) {
  console.error(`Migration failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  await db.close();
}
