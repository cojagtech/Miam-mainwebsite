// admin-panel/frontend/js/components/contentModal.js
import { contentApi } from "../api/content.api.js";
import { toast } from "./toast.js";
import { escapeHtml } from "../utils/dom.js";

let activeModalEl = null;

/**
 * Opens the Content Editor Modal for a given page and section.
 * @param {string} pageId
 * @param {string} sectionId
 * @param {Function} [onSaved] - callback when content is successfully saved
 */
export async function openContentModal(pageId, sectionId, onSaved = null) {
  // Close any existing modal
  closeContentModal();

  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.id = "content-editor-modal";

  backdrop.innerHTML = `
    <div class="modal-dialog" role="dialog" aria-modal="true">
      <div class="modal-header">
        <div>
          <div class="modal-header__meta">
            <span class="material-icons-outlined" style="font-size:16px;">edit_note</span>
            <span>Edit Section Content</span>
          </div>
          <h2 class="modal-header__title" id="modal-title">Loading section...</h2>
        </div>
        <button class="modal-header__close" aria-label="Close modal" type="button" id="modal-close-btn">
          <span class="material-icons-outlined">close</span>
        </button>
      </div>

      <div class="modal-body" id="modal-body">
        <div style="text-align:center; padding: 48px 16px; color:var(--color-text-muted);">
          <span class="material-icons-outlined" style="font-size:36px; animation:spin 1s linear infinite; color:var(--color-primary);">refresh</span>
          <p style="margin-top:12px;">Loading editable content...</p>
        </div>
      </div>

      <div class="modal-footer" id="modal-footer">
        <div class="modal-footer__status" id="modal-status"></div>
        <div class="modal-footer__actions">
          <button type="button" class="btn btn--ghost" id="modal-cancel-btn">Cancel</button>
          <button type="button" class="btn btn--primary" id="modal-save-btn" disabled>Save Changes</button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);
  activeModalEl = backdrop;

  // Trigger animation
  requestAnimationFrame(() => {
    backdrop.classList.add("is-open");
  });

  // Bind close events
  const closeBtn = backdrop.querySelector("#modal-close-btn");
  const cancelBtn = backdrop.querySelector("#modal-cancel-btn");
  closeBtn.addEventListener("click", closeContentModal);
  cancelBtn.addEventListener("click", closeContentModal);

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeContentModal();
  });

  // Fetch section content
  try {
    const data = await contentApi.getContent(pageId, sectionId);
    renderModalFields(backdrop, data, onSaved);
  } catch (err) {
    const bodyEl = backdrop.querySelector("#modal-body");
    bodyEl.innerHTML = `
      <div class="alert alert--error" style="margin:20px 0;">
        <span class="material-icons-outlined">error</span>
        <span>${escapeHtml(err.message || "Failed to load section content.")}</span>
      </div>
    `;
  }
}

/**
 * Closes the active content modal
 */
export function closeContentModal() {
  if (activeModalEl) {
    activeModalEl.classList.remove("is-open");
    setTimeout(() => {
      if (activeModalEl && activeModalEl.parentElement) {
        activeModalEl.remove();
      }
      activeModalEl = null;
    }, 200);
  }
}

/**
 * Renders the fields inside the modal dialog
 */
function renderModalFields(backdrop, sectionData, onSaved) {
  const { pageId, sectionId, sectionLabel, file, fields, etag, hasEditableFields } = sectionData;

  const titleEl = backdrop.querySelector("#modal-title");
  const bodyEl = backdrop.querySelector("#modal-body");
  const saveBtn = backdrop.querySelector("#modal-save-btn");
  const statusEl = backdrop.querySelector("#modal-status");

  titleEl.textContent = `${sectionLabel} Content`;
  statusEl.innerHTML = `
    <span class="material-icons-outlined" style="font-size:15px; color:var(--color-primary);">shield</span>
    <span>Checksum: <code>${escapeHtml(etag.slice(0, 8))}</code></span>
  `;

  if (!hasEditableFields || fields.length === 0) {
    bodyEl.innerHTML = `
      <div class="modal-empty">
        <span class="material-icons-outlined modal-empty__icon">code</span>
        <h3>No Editable Fields Detected</h3>
        <p style="margin-bottom:12px;">This component file has not yet been tagged with <code>data-cms="..."</code> attributes.</p>
        <p style="font-size:13px; color:var(--color-text-muted);">
          File: <code>${escapeHtml(file)}</code>
        </p>
        <div style="background:#faf8f5; border:1px dashed var(--color-border-strong); border-radius:8px; padding:14px; margin-top:16px; text-align:left; font-size:13px;">
          <strong>Quick Tagging Examples:</strong>
          <pre style="margin-top:6px; overflow-x:auto;">&lt;h2 data-cms="heading"&gt;Our Mission&lt;/h2&gt;
&lt;p data-cms="description"&gt;Some text here&lt;/p&gt;
&lt;img data-cms="hero-img" src="images/banner.jpg" alt="..."&gt;</pre>
        </div>
      </div>
    `;
    saveBtn.disabled = true;
    return;
  }

  // Render fields
  saveBtn.disabled = false;
  bodyEl.innerHTML = "";

  fields.forEach((f) => {
    const fieldCard = document.createElement("div");
    fieldCard.className = "editor-field";

    const typeClass = f.type ? `editor-field__tag--${f.type.toLowerCase()}` : "";
    const typeLabel = f.type ? f.type.toUpperCase() : "TEXT";

    if (f.type === "image") {
      const src = f.value || f.extra?.src || "";
      const alt = f.extra?.alt || "";
      fieldCard.innerHTML = `
        <div class="editor-field__header">
          <label class="editor-field__label">
            <span class="material-icons-outlined" style="font-size:16px; color:var(--color-primary);">image</span>
            ${escapeHtml(f.label)}
          </label>
          <span class="editor-field__tag ${typeClass}">${typeLabel}</span>
        </div>
        <div class="editor-field__image-row">
          <img class="editor-field__thumbnail" src="${escapeHtml(src)}" alt="Preview" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 80%22><rect fill=%22%23eee%22 width=%22100%22 height=%2280%22/><text fill=%22%23aaa%22 x=%2250%%22 y=%2250%%22 text-anchor=%22middle%22 dy=%22.3em%22 font-size=%2212%22>No Image</text></svg>'">
          <div class="editor-field__image-inputs">
            <div>
              <label style="font-size:12px; font-weight:600; color:var(--color-text-muted); margin-bottom:2px; display:block;">Image Path / URL</label>
              <input type="text" class="editor-field__input" data-key="${escapeHtml(f.key)}" data-role="src" value="${escapeHtml(src)}" placeholder="e.g. assets/images/hero.jpg">
            </div>
            <div>
              <label style="font-size:12px; font-weight:600; color:var(--color-text-muted); margin-bottom:2px; display:block;">Alt Description</label>
              <input type="text" class="editor-field__input" data-key="${escapeHtml(f.key)}" data-role="alt" value="${escapeHtml(alt)}" placeholder="Descriptive text for accessibility">
            </div>
          </div>
        </div>
      `;

      // Live update thumbnail on input
      const srcInput = fieldCard.querySelector('[data-role="src"]');
      const thumb = fieldCard.querySelector(".editor-field__thumbnail");
      srcInput.addEventListener("input", (e) => {
        thumb.src = e.target.value.trim() || "";
      });
    } else if (f.type === "richtext") {
      fieldCard.innerHTML = `
        <div class="editor-field__header">
          <label class="editor-field__label">
            <span class="material-icons-outlined" style="font-size:16px; color:var(--color-primary);">format_shapes</span>
            ${escapeHtml(f.label)}
          </label>
          <span class="editor-field__tag ${typeClass}">${typeLabel}</span>
        </div>
        <textarea class="editor-field__textarea" data-key="${escapeHtml(f.key)}" rows="4" placeholder="Enter content">${escapeHtml(f.value)}</textarea>
        <div class="editor-field__hint">Supports rich styling: &lt;strong&gt;, &lt;em&gt;, &lt;br&gt;, &lt;span&gt;, &lt;u&gt;</div>
      `;
    } else if (f.type === "bgimage") {
      const url = f.value || f.extra?.url || "";
      fieldCard.innerHTML = `
        <div class="editor-field__header">
          <label class="editor-field__label">
            <span class="material-icons-outlined" style="font-size:16px; color:var(--color-primary);">wallpaper</span>
            ${escapeHtml(f.label)}
          </label>
          <span class="editor-field__tag ${typeClass}">${typeLabel}</span>
        </div>
        <input type="text" class="editor-field__input" data-key="${escapeHtml(f.key)}" value="${escapeHtml(url)}" placeholder="e.g. assets/images/banner.jpg">
        <div class="editor-field__hint">Background Image URL applied via style="background-image: url(...)"</div>
      `;
    } else {
      // Standard Text
      fieldCard.innerHTML = `
        <div class="editor-field__header">
          <label class="editor-field__label">
            <span class="material-icons-outlined" style="font-size:16px; color:var(--color-primary);">title</span>
            ${escapeHtml(f.label)}
          </label>
          <span class="editor-field__tag ${typeClass}">${typeLabel}</span>
        </div>
        <input type="text" class="editor-field__input" data-key="${escapeHtml(f.key)}" value="${escapeHtml(f.value)}" placeholder="Enter text">
      `;
    }

    bodyEl.appendChild(fieldCard);
  });

  // Handle Save
  saveBtn.addEventListener("click", async () => {
    saveBtn.disabled = true;
    saveBtn.classList.add("is-busy");
    const origText = saveBtn.textContent;
    saveBtn.textContent = "Saving...";

    const updates = {};

    fields.forEach((f) => {
      if (f.type === "image") {
        const srcInput = bodyEl.querySelector(`[data-key="${f.key}"][data-role="src"]`);
        const altInput = bodyEl.querySelector(`[data-key="${f.key}"][data-role="alt"]`);
        updates[f.key] = {
          src: srcInput ? srcInput.value.trim() : "",
          alt: altInput ? altInput.value.trim() : "",
        };
      } else {
        const input = bodyEl.querySelector(`[data-key="${f.key}"]`);
        if (input) {
          updates[f.key] = input.value;
        }
      }
    });

    try {
      const result = await contentApi.saveContent(pageId, sectionId, updates, etag);
      toast.success(`Updated ${sectionLabel} successfully! Changes are live.`);
      closeContentModal();
      if (typeof onSaved === "function") {
        onSaved(result);
      }
    } catch (err) {
      toast.error(err.message || "Failed to save changes. Please try again.");
      saveBtn.disabled = false;
      saveBtn.classList.remove("is-busy");
      saveBtn.textContent = origText;
    }
  });
}
