import { config } from "../config/env.js";

// Base address the site's own paths (/frontend/...) are relative to. With SITE_URL set
// that's the live site; otherwise this server serves the site itself (local development).
export function siteBaseUrl(req) {
  return (config.siteUrl ?? `${req.protocol}://${req.get("host")}`).replace(/\/+$/, "");
}

// Public website's home page.
export function siteHomeUrl(req) {
  return config.siteUrl ?? `${siteBaseUrl(req)}/frontend/pages/index/index.html`;
}
