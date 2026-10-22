import { config } from "../config/env.js";

// Public website's home page. With SITE_URL set that's the live site; otherwise this server
// serves the site itself at /frontend (local development).
export function siteHomeUrl(req) {
  if (config.siteUrl) return config.siteUrl;
  return `${req.protocol}://${req.get("host")}/frontend/pages/index/index.html`;
}
