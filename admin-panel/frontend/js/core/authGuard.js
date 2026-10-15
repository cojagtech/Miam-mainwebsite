import { authApi } from "../api/auth.api.js";
import { ROUTES } from "../config/config.js";

// For protected pages: resolves with the logged-in admin, or sends the user to the login page.
export async function requireAdmin() {
  try {
    const { data } = await authApi.me();
    return data.admin;
  } catch (err) {
    if (err.status === 401) {
      window.location.replace(ROUTES.LOGIN);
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
