// Version history of a section's file, with Restore per version.
// Each entry is the file as it was *before* that save; restoring writes it back
// (and stores the current version first, so a restore can be undone too).

import { contentApi } from "../api/content.api.js";
import { escapeHtml } from "../utils/dom.js";
import { toast } from "./toast.js";

let activeEl = null;

const formatDate = (iso) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export function closeHistoryModal() {
  if (!activeEl) return;
  const el = activeEl;
  activeEl = null;
  el.classList.remove("is-open");
  setTimeout(() => el.remove(), 200);
}

// `onRestored(sectionData)` is called after a successful restore.
export async function openHistoryModal(pageId, sectionId, sectionLabel, onRestored) {
  closeHistoryModal();

  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="history-title">
      <div class="modal-header">
        <div>
          <div class="modal-header__meta">
            <span class="material-icons-outlined">history</span>
            <span>Version history</span>
          </div>
          <h2 class="modal-header__title" id="history-title">${escapeHtml(sectionLabel)}</h2>
        </div>
        <button class="modal-header__close" aria-label="Close" type="button" data-close>
          <span class="material-icons-outlined">close</span>
        </button>
      </div>
      <div class="modal-body" id="history-body"><p class="history-note">Loading…</p></div>
      <div class="modal-footer">
        <div class="modal-footer__status"></div>
        <div class="modal-footer__actions">
          <button type="button" class="btn btn--ghost" data-close>Close</button>
        </div>
      </div>
    </div>`;

  document.body.appendChild(backdrop);
  activeEl = backdrop;
  requestAnimationFrame(() => backdrop.classList.add("is-open"));

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop || e.target.closest("[data-close]")) closeHistoryModal();
  });

  const body = backdrop.querySelector("#history-body");

  let section, history;
  try {
    [section, history] = await Promise.all([
      contentApi.getContent(pageId, sectionId), // current checksum for the restore check
      contentApi.getHistory(pageId, sectionId),
    ]);
  } catch (err) {
    body.innerHTML = `<p class="history-note" style="color:var(--color-danger)">${escapeHtml(err.message)}</p>`;
    return;
  }

  if (!history.versions.length) {
    body.innerHTML = `<p class="history-note">No earlier versions yet. A version is stored every time this section is saved.</p>`;
    return;
  }

  body.innerHTML = `
    <p class="history-note">
      Each entry is how the section looked <strong>before</strong> that change. Restoring puts it back on the website;
      the current version is kept in this list, so you can switch back.
    </p>
    <ul class="history-list">
      ${history.versions
        .map(
          (v) => `
        <li class="history-item">
          <div>
            <div class="history-item__when">
              ${escapeHtml(formatDate(v.createdAt))}
              ${v.action === "restore" ? `<span class="history-item__tag">before restore</span>` : ""}
            </div>
            <div class="history-item__meta">
              ${escapeHtml(v.adminEmail ?? "unknown")}
              ${v.changedKeys?.length ? ` · changed: ${escapeHtml(v.changedKeys.join(", "))}` : ""}
            </div>
          </div>
          <button type="button" class="btn btn--ghost btn--sm" data-restore="${escapeHtml(v.id)}" data-when="${escapeHtml(formatDate(v.createdAt))}">
            <span class="material-icons-outlined">restore</span> Restore
          </button>
        </li>`,
        )
        .join("")}
    </ul>`;

  body.addEventListener("click", async (e) => {
    const button = e.target.closest("[data-restore]");
    if (!button) return;
    if (!window.confirm(`Put back the version from ${button.dataset.when}? It goes live on the website straight away.`)) return;

    button.disabled = true;
    button.classList.add("is-busy");
    try {
      const restored = await contentApi.restoreVersion(pageId, sectionId, button.dataset.restore, section.etag);
      toast.success(`${sectionLabel}: earlier version restored.`);
      closeHistoryModal();
      onRestored?.(restored);
    } catch (err) {
      toast.error(err.message);
      button.disabled = false;
      button.classList.remove("is-busy");
    }
  });
}
