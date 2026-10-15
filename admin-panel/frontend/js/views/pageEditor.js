// admin-panel/frontend/js/views/pageEditor.js
import { pagesApi } from "../api/pages.api.js";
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

  const page = await pagesApi.getPage(pageId);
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
  const previewHref = page.previewUrl || `/frontend/${page.page || ""}`;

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
              Select any section below to edit its text, headlines, and images.
            </p>
          </div>
          <span class="sidebar__badge sidebar__badge--coral">${sections.length} ${sections.length === 1 ? "Section" : "Sections"}</span>
        </div>

        ${
          sections.length > 0
            ? `
          <div class="sections-grid">
            ${sections
              .map(
                (sec, index) => `
              <div class="section-item">
                <div class="section-item__info">
                  <div style="display:flex; align-items:center; gap:8px;">
                    <span class="sidebar__badge" style="font-size:11px;">#${index + 1}</span>
                    <h3>${escapeHtml(sec.label)}</h3>
                  </div>
                  <div class="section-item__file">${escapeHtml(sec.file)}</div>
                </div>
                <button
                  type="button"
                  class="btn btn--ghost"
                  style="font-size:13px; height:36px; padding: 0 14px;"
                  data-action="edit-section"
                  data-section-id="${sec.id}"
                >
                  <span class="material-icons-outlined" style="font-size:16px;">edit</span>
                  Edit Content
                </button>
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
}
