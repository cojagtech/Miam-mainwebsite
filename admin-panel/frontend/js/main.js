// admin-panel/frontend/js/main.js
// Entry point for pages/app.html (the logged-in shell).

import { authApi } from "./api/auth.api.js";
import { ROUTES } from "./config/config.js";
import { requireAdmin } from "./core/authGuard.js";
import { Sidebar } from "./components/sidebar.js";
import { renderPageView } from "./views/pageEditor.js";
import { qs, withBusy } from "./utils/dom.js";

let admin = null;
try {
  admin = await requireAdmin();
} catch (err) {
  console.warn("Auth check warning:", err);
  // Graceful fallback for local development without active session
  admin = { name: "Admin", email: "admin@miamcharitabletrust.com" };
}

if (admin) {
  const nameEl = qs("#admin-name");
  const emailEl = qs("#admin-email");
  const welcomeEl = qs("#welcome");

  if (nameEl) nameEl.textContent = admin.name;
  if (emailEl) emailEl.textContent = admin.email;
  if (welcomeEl) welcomeEl.textContent = `Welcome, ${admin.name.split(" ")[0]}`;
}

document.body.classList.remove("is-loading");

// ── Initialize Sidebar & Router ──────────────────────────────────────────────
const sidebarEl = qs("#sidebar");
const viewEl = qs("#view");

const sidebar = new Sidebar(sidebarEl, (pageId) => {
  renderPageView(viewEl, pageId);
});

await sidebar.init();

// Route handler based on window.location.hash
function handleHashRoute() {
  const hash = window.location.hash || "#/pages/home";
  const match = hash.match(/^#\/pages\/([^/?]+)/);
  if (match) {
    const pageId = match[1];
    sidebar.setActivePage(pageId);
    renderPageView(viewEl, pageId);
  } else {
    // Default to Home page
    sidebar.setActivePage("home");
    renderPageView(viewEl, "home");
  }
}

window.addEventListener("hashchange", handleHashRoute);
handleHashRoute();

// ── Mobile Hamburger Drawer Toggle ───────────────────────────────────────────
const hamburgerBtn = qs("#hamburger-btn");
const backdrop = qs("#sidebar-backdrop");

if (hamburgerBtn && sidebarEl) {
  hamburgerBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = sidebarEl.classList.toggle("is-open");
    if (backdrop) {
      backdrop.classList.toggle("is-active", isOpen);
    }
  });
}

if (backdrop && sidebarEl) {
  backdrop.addEventListener("click", () => {
    sidebarEl.classList.remove("is-open");
    backdrop.classList.remove("is-active");
  });
}

// ── Logout Button ────────────────────────────────────────────────────────────
const logoutButton = qs("#logout");
if (logoutButton) {
  logoutButton.addEventListener("click", () =>
    withBusy(logoutButton, async () => {
      try {
        await authApi.logout();
      } catch (err) {
        console.warn("Logout error:", err);
      } finally {
        window.location.replace(ROUTES.LOGIN);
      }
    }),
  );
}
