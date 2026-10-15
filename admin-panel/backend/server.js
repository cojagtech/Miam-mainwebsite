import { createApp } from "./app.js";
import { config } from "./src/config/env.js";
import { logger } from "./src/utils/logger.js";

const app = await createApp();

const server = app.listen(config.port, () => {
  logger.info(`Admin API on http://localhost:${config.port}/api/v1 — admin UI at http://localhost:${config.port}/admin/`);
});

function shutdown(signal, code = 0) {
  logger.info({ signal }, "Shutting down");
  server.close(() => process.exit(code));
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("unhandledRejection", (err) => {
  logger.fatal({ err }, "Unhandled promise rejection");
  shutdown("unhandledRejection", 1);
});
