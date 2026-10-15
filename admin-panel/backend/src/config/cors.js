import { config } from "./env.js";

// Requests without an Origin header (same-origin GETs, curl) are allowed; browsers always
// send one on cross-origin calls, and only the configured admin frontend origins pass.
export const corsOptions = {
  origin(origin, callback) {
    callback(null, !origin || config.cors.origins.includes(origin));
  },
  credentials: true,
  methods: ["GET", "POST", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type"],
  maxAge: 600,
};
