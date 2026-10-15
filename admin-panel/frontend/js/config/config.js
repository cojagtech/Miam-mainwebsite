// When the backend serves this UI (http://<host>:5000/admin/…) everything is on that origin.
// Otherwise (e.g. VS Code Live Server on :5500) talk to the dev backend on port 5000 of the
// same hostname — keeping the hostname identical matters, because the login cookie is
// SameSite=Strict and "localhost" and "127.0.0.1" count as different sites.
const servedByBackend = window.location.pathname.startsWith("/admin/");

const BACKEND_ORIGIN = servedByBackend
  ? window.location.origin
  : `${window.location.protocol}//${window.location.hostname}:5000`;

export const CONFIG = Object.freeze({
  API_BASE: `${BACKEND_ORIGIN}/api/v1`,
  // The backend serves the public site at /frontend/… (unless SITE_URL is set on the server).
  SITE_URL: BACKEND_ORIGIN,
});

// Page paths, relative to /pages/.
export const ROUTES = Object.freeze({
  LOGIN: "login.html",
  APP: "app.html",
});
