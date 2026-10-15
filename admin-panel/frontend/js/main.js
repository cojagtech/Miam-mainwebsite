// Entry point for pages/app.html (the logged-in shell).

import { authApi } from "./api/auth.api.js";
import { ROUTES } from "./config/config.js";
import { requireAdmin } from "./core/authGuard.js";
import { qs, withBusy } from "./utils/dom.js";

const admin = await requireAdmin();

qs("#admin-name").textContent = admin.name;
qs("#admin-email").textContent = admin.email;
qs("#welcome").textContent = `Welcome, ${admin.name.split(" ")[0]}`;
document.body.classList.remove("is-loading");

const logoutButton = qs("#logout");
logoutButton.addEventListener("click", () =>
  withBusy(logoutButton, async () => {
    try {
      await authApi.logout();
    } finally {
      window.location.replace(ROUTES.LOGIN);
    }
  }),
);
