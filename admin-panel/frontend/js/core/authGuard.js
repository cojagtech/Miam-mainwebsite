import { authApi } from "../api/auth.api.js";
import { ROUTES } from "../config/config.js";

// For protected pages: resolves with { admin, idleTimeoutSeconds }, or sends the user to
// the login page when there is no valid session.
export async function requireAdmin() {
  try {
    const { data } = await authApi.me();
    return data;
  } catch (err) {
    if (err.status === 401) {
      const reason = err.details.code === "ACCESS_PENDING" ? "revoked" : "login";
      window.location.replace(`${ROUTES.LOGIN}?reason=${reason}`);
      return new Promise(() => {}); // never resolves; the page is navigating away
    }
    throw err;
  }
}

// For the login page: skip it when a valid session already exists.
export async function redirectIfLoggedIn() {
  try {
    await authApi.me();
    window.location.replace(ROUTES.APP);
  } catch {
    // not logged in (or server unreachable) — stay on the login page
  }
}
