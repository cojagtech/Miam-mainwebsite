// Where the public website lives (from /auth/me). The site's own paths look like
// /frontend/assets/... and must be opened on the website's domain, not the admin's.

let siteBase = window.location.origin;

export function setSiteUrl(url) {
  if (url) siteBase = url.replace(/\/+$/, "");
}

// Absolute URL for a site path; full URLs (https://…) and empty values pass through.
export function siteUrl(path = "") {
  if (!path || /^[a-z][a-z\d+.-]*:/i.test(path)) return path;
  return `${siteBase}${path.startsWith("/") ? "" : "/"}${path}`;
}
