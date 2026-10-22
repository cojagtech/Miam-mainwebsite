// Access Requests (super admin): approve new sign-ups as admins, revoke access.

import { accessApi } from "../api/access.api.js";
import { toast } from "../components/toast.js";
import { escapeHtml } from "../utils/dom.js";

const TABS = [
  { id: "unauthorized", label: "Pending requests", empty: "No pending requests. New sign-ups will appear here." },
  { id: "admin", label: "Admins", empty: "No admins yet. Approve a pending request to add one." },
];

const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—";

let activeTab = "unauthorized";

// `onPendingCountChange(count)` keeps the topbar badge in sync.
export async function renderAccessRequests(container, { onPendingCountChange } = {}) {
  container.innerHTML = `
    <div class="content-inner">
      <header class="page-header">
        <div>
          <div class="page-breadcrumb">
            <span class="material-icons-outlined">admin_panel_settings</span>
            <span>Super admin</span>
          </div>
          <h1 class="access__title">Access Requests</h1>
          <p class="access__subtitle">Approve people who signed up so they can edit the website, or revoke their access.</p>
        </div>
      </header>

      <div class="access__tabs" role="tablist" aria-label="Accounts">
        ${TABS.map(
          (t) => `
          <button class="access__tab" type="button" role="tab" data-tab="${t.id}"
            aria-selected="${t.id === activeTab}" tabindex="${t.id === activeTab ? 0 : -1}">
            ${t.label} <span class="access__count" data-count="${t.id}"></span>
          </button>`,
        ).join("")}
      </div>

      <section class="card access__panel" role="tabpanel" aria-live="polite">
        <div class="access__list" id="access-list"><p class="access__empty">Loading…</p></div>
      </section>
    </div>
  `;

  const listEl = container.querySelector("#access-list");

  async function load() {
    listEl.innerHTML = `<p class="access__empty">Loading…</p>`;
    try {
      const { data } = await accessApi.listAccounts(activeTab);
      onPendingCountChange?.(data.pendingCount);
      container.querySelector('[data-count="unauthorized"]').textContent = data.pendingCount || "";
      renderList(data.accounts);
    } catch (err) {
      listEl.innerHTML = `<p class="access__empty access__empty--error">${escapeHtml(err.message)}</p>`;
    }
  }

  function renderList(accounts) {
    const tab = TABS.find((t) => t.id === activeTab);
    if (!accounts.length) {
      listEl.innerHTML = `<p class="access__empty">${tab.empty}</p>`;
      return;
    }

    listEl.innerHTML = `
      <ul class="access__rows">
        ${accounts
          .map(
            (a) => `
          <li class="access__row">
            <div class="access__avatar" aria-hidden="true">${escapeHtml(a.name.charAt(0).toUpperCase())}</div>
            <div class="access__who">
              <div class="access__name">${escapeHtml(a.name)}</div>
              <div class="access__email">${escapeHtml(a.email)}</div>
            </div>
            <div class="access__meta">
              ${
                activeTab === "unauthorized"
                  ? `Signed up ${escapeHtml(formatDate(a.createdAt))}`
                  : `Last login ${escapeHtml(formatDate(a.lastLoginAt))}`
              }
            </div>
            <div class="access__actions">
              ${
                activeTab === "unauthorized"
                  ? `<button class="btn btn--primary btn--sm" type="button" data-action="approve" data-id="${escapeHtml(a.id)}" data-name="${escapeHtml(a.name)}">
                       <span class="material-icons-outlined">check</span> Approve as admin
                     </button>`
                  : `<button class="btn btn--danger btn--sm" type="button" data-action="revoke" data-id="${escapeHtml(a.id)}" data-name="${escapeHtml(a.name)}">
                       <span class="material-icons-outlined">block</span> Revoke access
                     </button>`
              }
            </div>
          </li>`,
          )
          .join("")}
      </ul>
    `;
  }

  listEl.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const { action, id, name } = button.dataset;
    if (action === "revoke" && !window.confirm(`Revoke ${name}'s access? They will be logged out and can't log in again until approved.`)) {
      return;
    }

    button.disabled = true;
    button.classList.add("is-busy");
    try {
      await accessApi.setRole(id, action === "approve" ? "admin" : "unauthorized");
      // toast renders HTML, so escape anything that came from user input
      toast.success(escapeHtml(action === "approve" ? `${name} is now an admin.` : `${name}'s access was revoked.`));
      await load();
    } catch (err) {
      toast.error(escapeHtml(err.message));
      button.disabled = false;
      button.classList.remove("is-busy");
    }
  });

  container.querySelectorAll("[data-tab]").forEach((tabButton) => {
    tabButton.addEventListener("click", () => {
      activeTab = tabButton.dataset.tab;
      container.querySelectorAll("[data-tab]").forEach((b) => {
        const selected = b === tabButton;
        b.setAttribute("aria-selected", String(selected));
        b.tabIndex = selected ? 0 : -1;
      });
      load();
    });
  });

  await load();
}
