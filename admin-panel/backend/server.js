import { createApp } from "./app.js";
import { config } from "./src/config/env.js";
import { startCleanupJob } from "./src/jobs/cleanup.job.js";
import { db } from "./src/providers/database.provider.js";
import { logger } from "./src/utils/logger.js";

let app;
try {
  app = await createApp();
} catch (err) {
  logger.fatal(err.message);
  await db.close().catch(() => {});
  process.exit(1);
}

const stopCleanup = startCleanupJob();

const server = app.listen(config.port, () => {
  logger.info(`Admin API on http://localhost:${config.port}/api/v1 — admin UI at http://localhost:${config.port}/admin/`);
});

function shutdown(signal, code = 0) {
  logger.info({ signal }, "Shutting down");
  stopCleanup();
  server.close(async () => {
    await db.close().catch(() => {});
    process.exit(code);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("unhandledRejection", (err) => {
  logger.fatal({ err }, "Unhandled promise rejection");
  shutdown("unhandledRejection", 1);
});
