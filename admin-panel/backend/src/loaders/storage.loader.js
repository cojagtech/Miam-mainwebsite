import fs from "node:fs/promises";
import { config } from "../config/env.js";
import { logger } from "../utils/logger.js";

// Creates the runtime folders and warns early if the site folder isn't reachable.
export async function storageLoader() {
  const { storageDir, logsDir, siteRoot } = config.paths;
  await fs.mkdir(storageDir, { recursive: true });
  await fs.mkdir(logsDir, { recursive: true });

  try {
    await fs.access(siteRoot, fs.constants.R_OK | fs.constants.W_OK);
  } catch {
    logger.warn({ siteRoot }, "SITE_ROOT is missing or not writable; content editing will fail");
  }
}
