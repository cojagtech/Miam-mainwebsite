// Append-only change log: one JSON object per line in logs/audit.log.

import fs from "node:fs/promises";
import path from "node:path";
import { config } from "../config/env.js";

const file = path.join(config.paths.logsDir, "audit.log");

export const auditLogProvider = {
  async write(entry) {
    const line = JSON.stringify({ time: new Date().toISOString(), ...entry });
    await fs.mkdir(config.paths.logsDir, { recursive: true });
    await fs.appendFile(file, `${line}\n`, "utf8");
  },
};
