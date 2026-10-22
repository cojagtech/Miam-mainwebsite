// admin-panel/frontend/js/views/pageEditor.js
import { pagesApi } from "../api/pages.api.js";
import { contentApi } from "../api/content.api.js";
import { openContentModal } from "../components/contentModal.js";
import { openHistoryModal } from "../components/historyModal.js";
import { siteUrl } from "../core/site.js";
import { escapeHtml } from "../utils/dom.js";

export async function renderPageView(containerEl, pageId) {
  containerEl.innerHTML = `
    <div class="content-inner">
      <div class="card" style="display:flex; align-items:center; justify-content:center; padding: 48px 24px;">
        <span class="material-icons-outlined" style="font-size:36px; animation:spin 1s linear infinite; color:var(--color-primary);">refresh</span>
        <span style="margin-left: 12px; color:var(--color-text-muted);">Loading page details...</span>
      </div>
    </div>
  `;

  let page;
  try {
    page = await pagesApi.getPage(pageId);
  } catch (err) {
    containerEl.innerHTML = `
      <div class="content-inner">
        <div class="card">
          <h1>Can't load this page</h1>
          <p>${escapeHtml(err.message)}</p>
          <button type="button" class="btn btn--primary" data-action="retry-page" style="margin-top:16px;">Try again</button>
        </div>
      </div>
    `;
    containerEl.querySelector('[data-action="retry-page"]').addEventListener("click", () => renderPageView(containerEl, pageId));
    return;
  }
  if (!page) {
    containerEl.innerHTML = `
      <div class="content-inner">
        <div class="card">
          <h1>Page Not Found</h1>
          <p>The requested page <code>${escapeHtml(pageId)}</code> could not be found in the registry.</p>
          <a href="#/pages/home" class="btn btn--primary" style="margin-top:16px;">Back to Home</a>
        </div>
      </div>
    `;
    return;
  }

  const sections = page.sections || [];
  const previewHref = siteUrl(page.previewUrl || `/frontend/${page.page || ""}`);

  containerEl.innerHTML = `
    <div class="content-inner">
      <!-- Breadcrumb & Actions Header -->
      <header class="page-header">
        <div>
          <div class="page-breadcrumb">
            <span>Pages</span>
            <span class="material-icons-outlined">chevron_right</span>
            <strong>${escapeHtml(page.label)}</strong>
          </div>
          <h1 style="font-size:28px; font-family:var(--font-heading); color:var(--color-primary-hover); margin-bottom:4px;">
            ${escapeHtml(page.label)}
          </h1>
          <div style="font-size:13px; color:var(--color-text-muted); display:flex; align-items:center; gap:8px;">
            <span class="material-icons-outlined" style="font-size:16px;">description</span>
            <code>${escapeHtml(page.page || "Dynamic Page")}</code>
          </div>
        </div>

        <div class="page-header__actions">
          <a href="${escapeHtml(previewHref)}" target="_blank" rel="noopener noreferrer" class="btn btn--ghost" style="font-size:13px; height:38px;">
            <span class="material-icons-outlined" style="font-size:16px;">open_in_new</span>
            Open live page
          </a>
        </div>
      </header>

      <!-- Page Sections Card -->
      <section class="card">
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 16px; border-bottom: 1px solid var(--color-border); padding-bottom: 12px;">
          <div>
            <h2 style="font-size:19px; margin-bottom:2px;">Editable Sections</h2>
            <p style="font-size:13.5px; color:var(--color-text-muted);">
              Select any section below to edit its text, headlines, and images. Changes apply immediately to the website.
            </p>
          </div>
          <span class="sidebar__badge sidebar__badge--coral">${sections.length} ${sections.length === 1 ? "Section" : "Sections"}</span>
        </div>

        ${
          sections.length > 0
            ? `
          <div class="sections-grid" id="sections-container">
            ${sections
              .map(
                (sec, index) => `
              <div class="section-item" id="section-row-${escapeHtml(sec.id)}" data-sec-id="${escapeHtml(sec.id)}">
                <div class="section-item__info">
                  <div style="display:flex; align-items:center; gap:8px; margin-bottom: 4px;">
                    <span class="sidebar__badge" style="font-size:11px;">#${index + 1}</span>
                    <h3>${escapeHtml(sec.label)}</h3>
                    <span class="section-meta-badge" id="badge-${escapeHtml(sec.id)}"></span>
                  </div>
                  <div class="section-item__file">${escapeHtml(sec.file)}</div>
                </div>
                <div class="section-item__actions">
                  <button
                    type="button"
                    class="btn btn--undo"
                    id="history-btn-${escapeHtml(sec.id)}"
                    data-action="section-history"
                    data-section-id="${escapeHtml(sec.id)}"
                    data-section-label="${escapeHtml(sec.label)}"
                    style="display:none;"
                    title="See earlier versions of this section and restore one"
                  >
                    <span class="material-icons-outlined" style="font-size:16px;">history</span>
                    History
                  </button>
                  <button
                    type="button"
                    class="btn btn--ghost"
                    style="font-size:13px; height:36px; padding: 0 14px;"
                    data-action="edit-section"
                    data-section-id="${escapeHtml(sec.id)}"
                  >
                    <span class="material-icons-outlined" style="font-size:16px;">edit</span>
                    Edit Content
                  </button>
                </div>
              </div>
            `,
              )
              .join("")}
          </div>
        `
            : `
          <div style="text-align:center; padding: 32px 16px; color:var(--color-text-muted);">
            <span class="material-icons-outlined" style="font-size:40px; color:var(--color-border-strong);">layers</span>
            <p style="margin-top:8px;">No editable sections tagged in this page yet.</p>
          </div>
        `
        }
      </section>
    </div>
  `;

  // Attach event listeners for Edit and History buttons
  const sectionsContainer = containerEl.querySelector("#sections-container");
  if (sectionsContainer) {
    sectionsContainer.addEventListener("click", (e) => {
      const editBtn = e.target.closest('[data-action="edit-section"]');
      const historyBtn = e.target.closest('[data-action="section-history"]');

      if (editBtn) {
        const secId = editBtn.dataset.sectionId;
        openContentModal(pageId, secId, (savedData) => {
          updateSectionState(secId, savedData);
        });
      } else if (historyBtn) {
        const secId = historyBtn.dataset.sectionId;
        openHistoryModal(pageId, secId, historyBtn.dataset.sectionLabel, (restored) => {
          updateSectionState(secId, restored);
        });
      }
    });

    // Asynchronously fetch status for each section to update badges & undo buttons
    sections.forEach((sec) => {
      contentApi
        .getContent(pageId, sec.id)
        .then((data) => {
          updateSectionState(sec.id, data);
        })
        .catch(() => {
          // If error loading preview info, keep default buttons
        });
    });
  }
}

/**
 * Updates the UI state of a section row (fields badge and history button visibility)
 */
function updateSectionState(sectionId, data) {
  const badgeEl = document.getElementById(`badge-${sectionId}`);
  const historyBtn = document.getElementById(`history-btn-${sectionId}`);

  if (badgeEl && data) {
    if (data.hasEditableFields && data.fields && data.fields.length > 0) {
      badgeEl.innerHTML = `<span class="section-badge--editable">${data.fields.length} editable ${data.fields.length === 1 ? "field" : "fields"}</span>`;
    } else {
      badgeEl.innerHTML = `<span class="sidebar__badge" style="font-size:10.5px; opacity:0.7;">Untagged</span>`;
    }
  }

  if (historyBtn && data) {
    historyBtn.style.display = data.historyCount > 0 ? "inline-flex" : "none";
    historyBtn.title = `${data.historyCount} earlier ${data.historyCount === 1 ? "version" : "versions"} — restore one`;
  }
}
