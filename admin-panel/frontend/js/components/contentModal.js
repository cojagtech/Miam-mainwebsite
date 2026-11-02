// admin-panel/frontend/js/components/contentModal.js
import { contentApi } from "../api/content.api.js";
import { toast } from "./toast.js";
import { siteUrl } from "../core/site.js";
import { escapeHtml } from "../utils/dom.js";

let activeModalEl = null;

// Grey "No Image" placeholder for thumbnails whose path doesn't load.
const NO_IMAGE =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 80"><rect fill="#eee" width="100" height="80"/>' +
      '<text fill="#aaa" x="50%" y="50%" text-anchor="middle" dy=".3em" font-size="12">No Image</text></svg>',
  );

// Same limit and types as the backend's ImageUploadService.
const UPLOAD_MAX_MB = 5;
const UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const UPLOAD_CONTROL = `
  <div class="editor-field__upload">
    <button type="button" class="btn btn--ghost btn--sm" data-upload-btn>
      <span class="material-icons-outlined">upload</span> Upload image
    </button>
    <input type="file" hidden accept="${UPLOAD_TYPES.join(",")}" data-upload-input>
    <span class="editor-field__hint">JPG, PNG, WebP or GIF, up to ${UPLOAD_MAX_MB} MB. It goes live when you save.</span>
  </div>
`;

// Keeps a thumbnail in step with its path input. Attached in JS: inline onerror="" handlers are
// blocked by the admin's CSP.
function bindThumbnail(thumb, input) {
  thumb.addEventListener("error", () => {
    if (thumb.src !== NO_IMAGE) thumb.src = NO_IMAGE;
  });
  input.addEventListener("input", (e) => {
    thumb.src = siteUrl(e.target.value.trim());
  });
}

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

  // Saving is held back during an upload, so it can't go out with the old image path.
  let uploadsRunning = 0;

  // An uploaded image only fills in the path input; nothing on the website changes until Save,
  // which stores the section's previous version in history as usual.
  function bindUpload(fieldCard, pathInput) {
    const button = fieldCard.querySelector("[data-upload-btn]");
    const fileInput = fieldCard.querySelector("[data-upload-input]");
    button.addEventListener("click", () => fileInput.click());

    fileInput.addEventListener("change", async () => {
      const file = fileInput.files[0];
      fileInput.value = ""; // so choosing the same file again fires "change"
      if (!file) return;
      if (!UPLOAD_TYPES.includes(file.type)) {
        toast.error("Only JPG, PNG, WebP or GIF images can be uploaded.");
        return;
      }
      if (file.size > UPLOAD_MAX_MB * 1024 * 1024) {
        toast.error(`The image is larger than ${UPLOAD_MAX_MB} MB. Please choose a smaller one.`);
        return;
      }

      uploadsRunning++;
      saveBtn.disabled = true;
      button.disabled = true;
      button.classList.add("is-busy");
      try {
        const { path } = await contentApi.uploadImage(file);
        pathInput.value = path;
        pathInput.dispatchEvent(new Event("input"));
        toast.success("Image uploaded. Save to put it on the website.");
      } catch (err) {
        // Status, not message: over PHP's post_max_size the JSON body can arrive unreadable.
        toast.error(err.status === 413 ? "The image is too large for the server. Please choose a smaller one." : err.message);
      } finally {
        uploadsRunning--;
        if (uploadsRunning === 0 && !saveBtn.classList.contains("is-busy")) saveBtn.disabled = false;
        button.disabled = false;
        button.classList.remove("is-busy");
      }
    });
  }

  fields.forEach((f) => {
    const fieldCard = document.createElement("div");
    fieldCard.className = "editor-field";

    const typeClass = f.type ? `editor-field__tag--${f.type.toLowerCase()}` : "";
    const typeLabel = f.type ? f.type.toUpperCase() : "TEXT";

    if (f.type === "image") {
      const src = f.value?.src ?? "";
      const alt = f.value?.alt ?? "";
      fieldCard.innerHTML = `
        <div class="editor-field__header">
          <label class="editor-field__label">
            <span class="material-icons-outlined" style="font-size:16px; color:var(--color-primary);">image</span>
            ${escapeHtml(f.label)}
          </label>
          <span class="editor-field__tag ${typeClass}">${typeLabel}</span>
        </div>
        <div class="editor-field__image-row">
          <img class="editor-field__thumbnail" src="${escapeHtml(siteUrl(src))}" alt="Preview">
          <div class="editor-field__image-inputs">
            <div>
              <label style="font-size:12px; font-weight:600; color:var(--color-text-muted); margin-bottom:2px; display:block;">Image Path / URL</label>
              <input type="text" class="editor-field__input" data-key="${escapeHtml(f.key)}" data-role="src" value="${escapeHtml(src)}" placeholder="e.g. assets/images/hero.jpg">
            </div>
            <div>
              <label style="font-size:12px; font-weight:600; color:var(--color-text-muted); margin-bottom:2px; display:block;">Alt Description</label>
              <input type="text" class="editor-field__input" data-key="${escapeHtml(f.key)}" data-role="alt" value="${escapeHtml(alt)}" placeholder="Descriptive text for accessibility">
            </div>
            ${UPLOAD_CONTROL}
          </div>
        </div>
      `;

      const srcInput = fieldCard.querySelector('[data-role="src"]');
      bindThumbnail(fieldCard.querySelector(".editor-field__thumbnail"), srcInput);
      bindUpload(fieldCard, srcInput);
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
        <div class="editor-field__hint">Keep the tags that are already there (icons, colours, links). Allowed: &lt;strong&gt;, &lt;em&gt;, &lt;br&gt;, &lt;span&gt;, &lt;a&gt;, &lt;u&gt;</div>
      `;
    } else if (f.type === "bgimage") {
      const url = f.value || "";
      fieldCard.innerHTML = `
        <div class="editor-field__header">
          <label class="editor-field__label">
            <span class="material-icons-outlined" style="font-size:16px; color:var(--color-primary);">wallpaper</span>
            ${escapeHtml(f.label)}
          </label>
          <span class="editor-field__tag ${typeClass}">${typeLabel}</span>
        </div>
        <div class="editor-field__image-row">
          <img class="editor-field__thumbnail" src="${escapeHtml(siteUrl(url))}" alt="Preview">
          <div class="editor-field__image-inputs">
            <input type="text" class="editor-field__input" data-key="${escapeHtml(f.key)}" value="${escapeHtml(url)}" placeholder="e.g. assets/images/banner.jpg">
            <div class="editor-field__hint">Background Image URL applied via style="background-image: url(...)"</div>
            ${UPLOAD_CONTROL}
          </div>
        </div>
      `;

      const urlInput = fieldCard.querySelector("[data-key]");
      bindThumbnail(fieldCard.querySelector(".editor-field__thumbnail"), urlInput);
      bindUpload(fieldCard, urlInput);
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
        ${
          f.value.length > 80
            ? `<textarea class="editor-field__textarea" data-key="${escapeHtml(f.key)}" rows="3" placeholder="Enter text">${escapeHtml(f.value)}</textarea>`
            : `<input type="text" class="editor-field__input" data-key="${escapeHtml(f.key)}" value="${escapeHtml(f.value)}" placeholder="Enter text">`
        }
      `;
    }

    bodyEl.appendChild(fieldCard);
  });

  // Only fields whose value actually changed are sent, so untouched fields are never rewritten.
  function collectChanges() {
    const updates = {};
    const same = (a, b) => a.replace(/\s+/g, " ").trim() === b.replace(/\s+/g, " ").trim();

    fields.forEach((f) => {
      const selector = `[data-key="${CSS.escape(f.key)}"]`;
      if (f.type === "image") {
        const src = bodyEl.querySelector(`${selector}[data-role="src"]`)?.value.trim() ?? f.value.src;
        const alt = bodyEl.querySelector(`${selector}[data-role="alt"]`)?.value.trim() ?? f.value.alt;
        const change = {};
        if (src !== f.value.src) change.src = src;
        if (alt !== f.value.alt) change.alt = alt;
        if (Object.keys(change).length) updates[f.key] = change;
      } else {
        const input = bodyEl.querySelector(selector);
        if (input && !same(input.value, f.value)) updates[f.key] = input.value;
      }
    });
    return updates;
  }

  // Shows the server's per-field messages (path "updates.<key>" or "updates.<key>.src").
  function showFieldErrors(errors = []) {
    bodyEl.querySelectorAll(".editor-field__error").forEach((el) => el.remove());
    for (const { path, message } of errors) {
      const key = path.replace(/^updates\./, "").split(".")[0];
      const input = bodyEl.querySelector(`[data-key="${CSS.escape(key)}"]`);
      if (!input) continue;
      const note = document.createElement("p");
      note.className = "editor-field__error";
      note.textContent = message;
      input.closest(".editor-field")?.append(note);
    }
  }

  saveBtn.addEventListener("click", async () => {
    showFieldErrors();
    const updates = collectChanges();
    if (!Object.keys(updates).length) {
      toast.info("Nothing to save — you haven't changed anything.");
      return;
    }

    saveBtn.disabled = true;
    saveBtn.classList.add("is-busy");
    const origText = saveBtn.textContent;
    saveBtn.textContent = "Saving...";

    try {
      const result = await contentApi.saveContent(pageId, sectionId, updates, etag);
      if (result.saved) toast.success(`${sectionLabel}: ${result.message}`);
      else toast.info(result.message);
      closeContentModal();
      if (typeof onSaved === "function") {
        onSaved(result);
      }
    } catch (err) {
      showFieldErrors(err.errors);
      toast.error(err.message || "Failed to save changes. Please try again.");
      saveBtn.disabled = false;
      saveBtn.classList.remove("is-busy");
      saveBtn.textContent = origText;
    }
  });
}
