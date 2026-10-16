import compression from "compression";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { config } from "../config/env.js";
import { corsOptions } from "../config/cors.js";
import { errorHandler } from "../middlewares/error.middleware.js";
import { notFound } from "../middlewares/notFound.middleware.js";
import { originCheck } from "../middlewares/originCheck.middleware.js";
import { apiLimiter } from "../middlewares/rateLimit.middleware.js";
import { requestId } from "../middlewares/requestId.middleware.js";
import routes from "../routes/index.js";
import { logger } from "../utils/logger.js";

export function expressLoader(app) {
  const siteOrigins = config.siteUrl ? [new URL(config.siteUrl).origin] : [];

  app.disable("x-powered-by");
  // Behind Nginx/Apache in production, so req.ip and req.protocol come from the proxy headers.
  app.set("trust proxy", config.isProd ? 1 : false);

  app.use(requestId);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => req.id,
      quietReqLogger: true,
      serializers: {
        req: (req) => ({ id: req.id, method: req.method, url: req.url }),
        res: (res) => ({ statusCode: res.statusCode }),
      },
      customLogLevel: (req, res, err) => (err || res.statusCode >= 500 ? "error" : "info"),
      customSuccessMessage: (req, res, ms) => `${req.method} ${req.originalUrl} ${res.statusCode} ${Math.round(ms)}ms`,
    }),
  );

  // Without SITE_URL, this server also serves the public site (for previews), at the same
  // /frontend/... paths the site links to. Mounted before helmet: the site needs its own
  // inline scripts and third-party embeds, which the admin's strict CSP would block.
  if (!config.siteUrl) app.use("/frontend", express.static(config.paths.siteRoot));

  app.use(
    helmet({
      strictTransportSecurity: config.isProd,
      contentSecurityPolicy: {
        directives: {
          "default-src": ["'self'"],
          "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          "font-src": ["'self'", "https://fonts.gstatic.com"],
          "img-src": ["'self'", "data:", ...siteOrigins],
          "frame-src": ["'self'", ...siteOrigins],
          "connect-src": ["'self'"],
          // Local dev runs over plain http; only force https in production.
          "upgrade-insecure-requests": config.isProd ? [] : null,
        },
      },
    }),
  );
  app.use(compression());
  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));

  // The admin frontend is served at /admin, so the UI and API share one origin.
  // In development it can also run from Live Server (any localhost port is allowed).
  app.use("/admin", express.static(config.paths.adminFrontend));
  app.get("/favicon.ico", (req, res) => res.status(204).end());
  app.get("/", (req, res) => res.redirect("/admin/"));

  app.use("/api/v1", cors(corsOptions), apiLimiter, originCheck, routes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
