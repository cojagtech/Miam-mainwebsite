import { config } from "./env.js";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

// CORS_ORIGIN origins are always allowed. In development any localhost port is too,
// so the admin UI works from Live Server or similar without extra settings.
export function isAllowedOrigin(origin) {
  if (config.cors.origins.includes(origin)) return true;
  if (config.isProd) return false;
  try {
    return LOCAL_HOSTS.has(new URL(origin).hostname);
  } catch {
    return false;
  }
}

// Requests without an Origin header (same-origin GETs, curl) are allowed.
export const corsOptions = {
  origin(origin, callback) {
    callback(null, !origin || isAllowedOrigin(origin));
  },
  credentials: true,
  methods: ["GET", "POST", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type"],
  maxAge: 600,
};
