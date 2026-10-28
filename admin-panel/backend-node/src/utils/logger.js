import pino from "pino";
import { config } from "../config/env.js";

// Pretty, one-line-per-request output in development — but only if pino-pretty (a dev
// dependency) is installed, so a server set up with `npm ci --omit=dev` still starts.
function hasPrettyPrinter() {
  try {
    import.meta.resolve("pino-pretty");
    return true;
  } catch {
    return false;
  }
}

export const logger = pino({
  level: config.logLevel,
  redact: {
    paths: ["req.headers.cookie", "req.headers.authorization", 'res.headers["set-cookie"]'],
    censor: "[redacted]",
  },
  ...(!config.isProd &&
    hasPrettyPrinter() && {
      transport: {
        target: "pino-pretty",
        // Request details stay in the JSON logs (production); dev output is one line per request.
        options: { colorize: true, translateTime: "HH:MM:ss", ignore: "pid,hostname,reqId,req,res,responseTime" },
      },
    }),
});
