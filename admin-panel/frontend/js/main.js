// admin-panel/frontend/js/main.js
// Entry point for pages/app.html (the logged-in shell).

import { accessApi } from "./api/access.api.js";
import { authApi } from "./api/auth.api.js";
import { ROUTES } from "./config/config.js";
import { requireAdmin } from "./core/authGuard.js";
import { setSiteUrl } from "./core/site.js";
import { Sidebar } from "./components/sidebar.js";
import { startSessionWatch } from "./services/session.service.js";
import { renderAccessRequests } from "./views/accessRequests.view.js";
import { renderPageView } from "./views/pageEditor.js";
import { escapeHtml, qs, withBusy } from "./utils/dom.js";

const ACCESS_ROUTE = "#/access-requests";

let admin;
try {
  const session = await requireAdmin(); // redirects to the login page when not logged in
  admin = session.admin;
  setSiteUrl(session.siteUrl);
  startSessionWatch(session);
} catch (err) {
  document.body.classList.remove("is-loading");
  qs("#view").innerHTML = `
    <div class="content-inner">
      <section class="card">
        <h1>Can't reach the server</h1>
        <p>${escapeHtml(err.message)}</p>
        <button class="btn btn--primary" type="button" id="retry" style="margin-top:16px;">Try again</button>
      </section>
    </div>`;
  qs("#retry").addEventListener("click", () => window.location.reload());
  throw err;
}

const isSuperAdmin = admin.role === "super_admin";

qs("#admin-name").textContent = admin.name;
qs("#admin-email").textContent = isSuperAdmin ? `${admin.email} · Super admin` : admin.email;
document.body.classList.remove("is-loading");

// ── Access Requests (super admin only) ───────────────────────────────────────
const accessButton = qs("#access-requests-btn");
const accessBadge = qs("#access-requests-badge");

function setPendingCount(count) {
  accessBadge.textContent = count > 0 ? String(count) : "";
  accessButton.title = count > 0 ? `Access Requests (${count} pending)` : "Access Requests";
}

if (isSuperAdmin) {
  accessButton.hidden = false;
  accessApi
    .pendingCount()
    .then(({ data }) => setPendingCount(data.count))
    .catch(() => {});
}

// ── Sidebar & router ─────────────────────────────────────────────────────────
const sidebarEl = qs("#sidebar");
const viewEl = qs("#view");

const sidebar = new Sidebar(sidebarEl, (pageId) => {
  renderPageView(viewEl, pageId);
});

await sidebar.init();

function handleHashRoute() {
  const hash = window.location.hash || "#/pages/home";

  if (hash === ACCESS_ROUTE && isSuperAdmin) {
    sidebar.setActivePage(null);
    accessButton.setAttribute("aria-current", "page");
    renderAccessRequests(viewEl, { onPendingCountChange: setPendingCount });
    return;
  }
  accessButton.removeAttribute("aria-current");

  const match = hash.match(/^#\/pages\/([^/?]+)/);
  const pageId = match ? match[1] : "home";
  sidebar.setActivePage(pageId);
  renderPageView(viewEl, pageId);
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
        window.location.replace(`${ROUTES.LOGIN}?reason=logout`);
      }
    }),
  );
}
