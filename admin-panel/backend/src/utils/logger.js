import pino from "pino";
import { config } from "../config/env.js";

export const logger = pino({
  level: config.isTest ? "silent" : config.logLevel,
  redact: {
    paths: ["req.headers.cookie", "req.headers.authorization", 'res.headers["set-cookie"]'],
    censor: "[redacted]",
  },
  ...(!config.isProd &&
    !config.isTest && {
      transport: {
        target: "pino-pretty",
        // Request details stay in the JSON logs (production); dev output is one line per request.
        options: { colorize: true, translateTime: "HH:MM:ss", ignore: "pid,hostname,reqId,req,res,responseTime" },
      },
    }),
});
