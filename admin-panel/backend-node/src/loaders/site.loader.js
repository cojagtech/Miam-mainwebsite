import fs from "node:fs/promises";
import { config } from "../config/env.js";
import { logger } from "../utils/logger.js";

// Warns early if the public site folder isn't reachable (needed once content editing exists).
export async function siteLoader() {
  try {
    await fs.access(config.paths.siteRoot, fs.constants.R_OK | fs.constants.W_OK);
  } catch {
    logger.warn({ siteRoot: config.paths.siteRoot }, "SITE_ROOT is missing or not writable; content editing will fail");
  }
}
