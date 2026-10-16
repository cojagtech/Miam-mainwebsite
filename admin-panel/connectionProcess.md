# Mïam Website ↔ Admin Panel Connection Process

> **Document Version:** 1.0.0  
> **Target System:** Mïam Charitable Trust Website (`frontend/`) and Admin Panel (`admin-panel/`)  
> **Status:** Architectural Blueprint & Implementation Specification  
> **Scope:** Detailed guide on connecting the Admin Panel sidebar and section editor directly to the original website's component HTML files so that content edits immediately reflect on the live website.

---

## 1. Executive Summary

The Mïam website is built with a clean, high-performance static architecture: HTML pages in `frontend/pages/` dynamically load modular HTML component fragments from `frontend/component/` using `frontend/js/componentLoader.js`.

The goal of this connection process is to link every page and section in the **Admin Panel Sidebar** to its corresponding HTML file on the website, allowing non-technical admins to edit text, headlines, and images directly through the admin panel UI. When an admin clicks **"Save Changes"**, the backend patches the exact HTML file on disk. Because the website loads these HTML fragments directly, **any change saved in the admin panel reflects immediately on the website without requiring any build step, code compilation, or server restart.**

```
┌────────────────────────────────────────────────────────┐
│               Admin Panel User Interface               │
│  Sidebar (3-Level Navigation) ➔ Select Page ➔ Section  │
│  ➔ Click "Edit Content" ➔ Pop-up Modal Form           │
└───────────────────────────┬────────────────────────────┘
                            │
                            │ 1. GET /api/v1/content/:pageId/:sectionId
                            │ 2. PUT /api/v1/content/:pageId/:sectionId (new text/images)
                            ▼
┌────────────────────────────────────────────────────────┐
│                   Admin Panel Backend                  │
│  - Content Service: Validates changes                  │
│  - File Mutex Lock: Prevents simultaneous collisions   │
│  - Backup Provider: Saves pre-edit snapshot            │
│  - Byte-Range HTML Patcher: Modifies ONLY tagged text  │
└───────────────────────────┬────────────────────────────┘
                            │
                            │ Writes directly to disk (atomic write)
                            ▼
┌────────────────────────────────────────────────────────┐
│                Original Website Files                  │
│  d:\miam-admin\frontend\component\...\*.html          │
│  (e.g., hero.html, aboutmiam.html, initiatives.html)   │
└───────────────────────────┬────────────────────────────┘
                            │
                            │ componentLoader.js fetches on page load
                            ▼
┌────────────────────────────────────────────────────────┐
│                   Live Public Website                  │
│  Instant Reflection! Visitors see updated content.    │
└────────────────────────────────────────────────────────┘
```

---

## 2. Core Architecture: In-Place `data-cms` Tag & Patch

### 2.1 The Problem with Naive CMS Solutions
- **Moving content to JSON/Database:** Would require rewriting over 30+ pages and 100+ components to become JS-rendered templates, harming SEO, load speed, and site simplicity.
- **Re-serializing full HTML with DOM parsers:** Reformats the entire document, destroying whitespace, stripping comments, breaking inline scripts, and creating massive git diffs.

### 2.2 The Chosen Solution: Source-Location Byte Patching
1. **`data-cms` Tagging:** Elements on the website that should be editable are marked with a lightweight `data-cms="<key>"` attribute in their HTML file. The browser ignores this attribute completely, keeping the public site 100% identical.
   ```html
   <!-- Example in frontend/component/index/hero/hero.html -->
   <h1 data-cms="title" data-cms-label="Hero Title">Empowering Communities, Transforming Lives</h1>
   <p data-cms="subtitle" data-cms-label="Hero Subtitle">Join us in driving sustainable change...</p>
   <img data-cms="heroImage" data-cms-label="Hero Banner Image" src="/frontend/assets/image/hero.jpg" alt="Children smiling" />
   ```
2. **Field Extraction (Read Flow):** The backend parses the component file using `parse5` with source location tracking enabled. It finds every `[data-cms]` element, extracts its current content, tag type, and exact character offsets.
3. **Byte-Accurate Patching (Write Flow):** When saving, the backend replaces **only the exact character span** of the changed text or attribute. Everything else—CSS classes, IDs, surrounding tags, inline JavaScript, comments, and line indentation—remains bit-for-bit unchanged.
4. **Atomic File Write:** Changes are written to a temporary file (`hero.html.tmp`) and then atomically renamed to replace `hero.html`. This ensures zero downtime or file corruption if a write is interrupted.

---

## 3. Directory & File Plan: What Will Be Created

Below is the complete inventory of folders and files to be created and updated during the connection process.

```
d:\miam-admin\
│
├── admin-panel\
│   ├── connectionProcess.md                   ✅ (This blueprint)
│   │
│   ├── backend\
│   │   └── src\
│   │       ├── constants\
│   │       │   └── fieldTypes.js              [NEW] Field type definitions (text, richtext, image, bgimage)
│   │       │
│   │       ├── utils\
│   │       │   └── hash.js                    [NEW] Fast SHA-256 hash for ETag generation and conflict detection
│   │       │
│   │       ├── providers\
│   │       │   ├── siteFs.provider.js         [NEW] Safe path resolution inside SITE_ROOT and atomic writes
│   │       │   ├── htmlContent.provider.js    [NEW] parse5 parser for field extraction and byte-accurate patching
│   │       │   ├── lock.provider.js           [NEW] In-memory per-file mutex to prevent concurrent save conflicts
│   │       │   ├── backup.provider.js         [NEW] Local backup snapshots of HTML files before saving edits
│   │       │   └── sanitizer.provider.js      [NEW] Sanitizes richtext fields to allow safe formatting (b, i, strong, em, br)
│   │       │
│   │       ├── validators\
│   │       │   └── content.validator.js       [NEW] Joi schema validation for incoming content field payloads
│   │       │
│   │       ├── services\
│   │       │   └── content.service.js         [NEW] Orchestrates reading, locking, backup, patching, saving & audit logging
│   │       │
│   │       ├── controllers\
│   │       │   └── content.controller.js      [NEW] Express controller for GET/PUT /api/v1/content/:pageId/:sectionId
│   │       │
│   │       ├── routes\
│   │       │   ├── content.routes.js          [NEW] Express routes mounted under /api/v1/content
│   │       │   └── index.js                   [MODIFY] Mount content.routes.js under /api/v1/content
│   │       │
│   │       └── scripts\
│   │           ├── cmsScan.js                 [NEW] CLI script to scan website components and auto-propose data-cms tags
│   │           └── cmsVerify.js               [NEW] CLI script to verify all registry files exist and keys are unique
│   │
│   └── frontend\
│       ├── css\
│       │   ├── editor.css                     [NEW] Styles for modal dialogs, field inputs, image pickers & diff previews
│       │   └── toast.css                      [NEW] Toast notification styling for save successes and errors
│       │
│       ├── js\
│       │   ├── api\
│       │   │   └── content.api.js             [NEW] API client for fetching and saving section content
│       │   │
│       │   ├── components\
│       │   │   ├── toast.js                   [NEW] Floating notification alerts (Success, Error, Warning)
│       │   │   └── contentModal.js            [NEW] Interactive modal editor for editing section fields
│       │   │
│       │   └── views\
│       │       └── pageEditor.js              [MODIFY] Wire "Edit Content" buttons to open the contentModal
│       │
│       └── pages\
│           └── app.html                       [MODIFY] Include editor.css and toast.css
│
└── frontend\                                  (The original website)
    └── component\                             (HTML component files to be tagged with data-cms)
        ├── index\hero\hero.html               [TAG] Add data-cms tags to editable headlines, text, and images
        ├── index\aboutMiam\aboutmiam.html     [TAG]
        ├── index\...\...                      [TAG]
        └── ...                                [TAG] Remaining sections across all 31+ website pages
```

---

## 4. Detailed Specification of Files to Create

### 4.1 Backend Implementation

#### 1. `backend/src/constants/fieldTypes.js`
- **Purpose:** Defines the allowed field types and their editing capabilities.
- **Exports:**
  - `FIELD_TYPES`:
    - `TEXT`: Plain text only (headings, button labels, badge text, stats numbers).
    - `RICHTEXT`: Text with inline styling allowed (`<strong>`, `<em>`, `<b>`, `<i>`, `<br>`).
    - `IMAGE`: `<img>` tags (`src` URL and `alt` description).
    - `BGIMAGE`: Inline `style="background-image: url(...)"` sections.

#### 2. `backend/src/utils/hash.js`
- **Purpose:** Generates a SHA-256 hash of the HTML file content.
- **Function:** `computeFileHash(content: string): string`
- **Usage:** Sent to the frontend as an `etag`. When saving, the frontend sends `ifMatch: etag`. If someone else edited the file in the meantime, the server rejects the save with `409 Conflict`, preventing accidental overwrites.

#### 3. `backend/src/providers/siteFs.provider.js`
- **Purpose:** File system security sandbox for the website files.
- **Functions:**
  - `safeResolve(relativePath: string): string` — Guarantees the resolved absolute path never escapes `d:\miam-admin\frontend\` (prevents path traversal vulnerabilities like `../../`).
  - `readComponentHtml(relativePath: string): Promise<string>` — Reads the raw HTML content of a component.
  - `writeComponentHtmlAtomic(relativePath: string, newContent: string): Promise<void>` — Writes to a `.tmp` file and atomically renames it.

#### 4. `backend/src/providers/sanitizer.provider.js`
- **Purpose:** Strips dangerous HTML (scripts, iframes, onerror handlers) from rich text inputs.
- **Function:** `sanitizeHtmlContent(dirtyHtml: string): string`
- **Allowlist:** Only `['b', 'i', 'strong', 'em', 'br', 'span']`. All other tags and attributes are removed.

#### 5. `backend/src/providers/htmlContent.provider.js`
- **Purpose:** The core parsing and patching engine using `parse5`.
- **Functions:**
  - `extractFields(html: string): { fields: Array<CmsField>, etag: string }`
    - Parses HTML with `sourceCodeLocationInfo: true`.
    - Recursively visits DOM nodes looking for `data-cms` attribute.
    - Determines field type automatically if `data-cms-type` is not explicitly set:
      - `<img data-cms="...">` ➔ `IMAGE` (extracts `src` and `alt`).
      - Element with `background-image` ➔ `BGIMAGE`.
      - Element containing formatting tags (`<strong>`, `<em>`, `<br>`) ➔ `RICHTEXT`.
      - Element containing only text ➔ `TEXT`.
    - Returns array of editable field objects with keys, labels, current values, and character start/end offsets.
  - `patchFields(originalHtml: string, changedFields: Record<string, any>): string`
    - Re-parses original HTML to get precise byte offsets of each `data-cms` target.
    - Sorts byte replacements from end of file to start (descending offset order) so that modifying early characters does not shift the offsets of later characters.
    - Replaces only the inner content (or attribute value) of each field.
    - Returns the modified HTML string without touching any untouched bytes.

#### 6. `backend/src/providers/lock.provider.js`
- **Purpose:** In-memory file mutex to prevent two admins from editing and saving the same file simultaneously.
- **Functions:**
  - `acquireFileLock(filePath: string): Promise<ReleaseFunction>`
  - Queues concurrent save requests so they execute sequentially rather than corrupting the file.

#### 7. `backend/src/providers/backup.provider.js`
- **Purpose:** Manages the single-slot previous version backup for each component file.
- **Functions:**
  - `savePreviousVersion(pageId: string, sectionId: string, currentHtml: string): Promise<void>`
    - Saves `currentHtml` to `admin-panel/backend/backups/content/<pageId>_<sectionId>.previous.html`.
    - Overwrites any earlier backup so that only the state immediately before the last change is stored.
  - `getPreviousVersion(pageId: string, sectionId: string): Promise<string | null>`
    - Reads the stored `.previous.html` file, or returns null if no previous change exists.
  - `hasPreviousVersion(pageId: string, sectionId: string): Promise<boolean>`
    - Checks if an undo operation is available for this section.
  - `restorePreviousVersion(pageId: string, sectionId: string): Promise<string>`
    - Reads `.previous.html` and deletes the backup file upon successful restoration.

#### 8. `backend/src/validators/content.validator.js`
- **Purpose:** Joi schema validation for API requests.
- **Validation Rules:**
  - `pageId`: string, alphanumeric with hyphens.
  - `sectionId`: string, alphanumeric with hyphens.
  - `fields`: object containing field keys and string values.
  - `ifMatch`: string (optional ETag for concurrency check).

#### 9. `backend/src/services/content.service.js`
- **Purpose:** Orchestration layer coordinating the full read/write workflow.
- **Methods:**
  - `getSectionFields(pageId: string, sectionId: string)`:
    1. Looks up the page and section in `pages.registry.js`.
    2. Resolves the section file via `siteFs.safeResolve()`.
    3. Reads HTML and extracts all `[data-cms]` fields using `htmlContent.provider.js`.
    4. Computes SHA-256 ETag.
    5. Returns `{ pageId, sectionId, file, fields, etag }`.
  - `saveSectionFields(pageId: string, sectionId: string, updates: Record<string, any>, ifMatch: string, adminUser: object)`:
    1. Resolves file path from registry.
    2. Acquires file lock.
    3. Reads current file content and verifies `ifMatch` ETag matches (guards against mid-air collisions).
    4. Creates a backup of the original file.
    5. Sanitizes rich text inputs.
    6. Patches HTML via `htmlContent.patchFields()`.
    7. Writes atomically to disk via `siteFs.writeComponentHtmlAtomic()`.
    8. Writes audit log entry (`admin_id`, `action: "content.update"`, `pageId`, `sectionId`, `file`).
    9. Releases file lock.
    10. Returns `{ success: true, newEtag: string, message: "Content updated successfully" }`.

#### 10. `backend/src/controllers/content.controller.js` & `backend/src/routes/content.routes.js`
- **Routes:**
  - `GET  /api/v1/content/:pageId/:sectionId` ➔ Protected by `authenticate`. Returns fields & ETag.
  - `PUT  /api/v1/content/:pageId/:sectionId` ➔ Protected by `authenticate`. Validates body, applies save pipeline.
- Mounted in `backend/src/routes/index.js` under `/content`.

---

### 4.2 Frontend Implementation

#### 1. `frontend/js/api/content.api.js`
- **Purpose:** HTTP client helper for content interactions.
- **Methods:**
  - `getContent(pageId, sectionId)`: Calls `GET /api/v1/content/:pageId/:sectionId`.
  - `saveContent(pageId, sectionId, fields, ifMatch)`: Calls `PUT /api/v1/content/:pageId/:sectionId`.

#### 2. `frontend/js/components/contentModal.js`
- **Purpose:** Renders an elegant, floating modal dialog when the user clicks **"Edit Content"** on any section card in the admin panel.
- **Key Features:**
  - **Dynamic Form Generation:** Inspects the returned `fields` array and generates appropriate inputs:
    - `TEXT`: Single-line `<input type="text">` or multi-line `<textarea>`.
    - `RICHTEXT`: Multi-line editor with quick formatting toolbar (Bold `<strong>`, Italic `<em>`, Line Break `<br>`).
    - `IMAGE`: Image URL input, live image preview thumbnail, and `alt` text input.
  - **Diff Highlighting:** Highlights modified fields so the admin clearly sees what changed.
  - **Conflict Handling:** If another admin saved the page while the modal was open, prompts the user to reload the latest version without losing data.
  - **Instant Feedback:** Shows a loading spinner during save, then triggers a success toast and updates the section card state.

#### 3. `frontend/js/components/toast.js` & `frontend/css/toast.css`
- **Purpose:** Non-intrusive floating alert system at the top-right of the screen.
- **Usage:**
  - `Toast.success("Section updated! Changes are now live on the website.")`
  - `Toast.error("Could not save changes: " + error.message)`

#### 4. Enhancements to `frontend/js/views/pageEditor.js`
- **Wiring:** Currently, the section cards render a button:
  ```html
  <button type="button" class="btn btn--ghost" data-action="edit-section" data-section-id="${sec.id}">
    <span class="material-icons-outlined">edit</span> Edit Content
  </button>
  ```
- We will wire an event listener to this button:
  - When clicked, it calls `contentModal.open(pageId, sectionId, sectionLabel)`.
  - The modal opens, fetches the section's fields, and displays the editing form.

---

## 5. Website Component Tagging Strategy (`data-cms`)

To connect an existing component HTML file to the editor, we add `data-cms` attributes to its editable tags.

### 5.1 Tagging Syntax & Convention
| Attribute | Required | Example | Description |
|---|---|---|---|
| `data-cms="<key>"` | Yes | `data-cms="heroTitle"` | Unique identifier for this field within this component file. |
| `data-cms-type="<type>"` | Optional | `data-cms-type="text"` | `text`, `richtext`, `image`, or `bgimage`. Auto-detected if omitted. |
| `data-cms-label="<label>"` | Optional | `data-cms-label="Main Headline"` | Friendly label shown in the admin editor modal. Auto-generated from key if omitted. |
| `data-cms-max="<num>"` | Optional | `data-cms-max="120"` | Maximum character limit enforced by the validator. |

### 5.2 Example Before and After Tagging

#### Before (`frontend/component/index/hero/hero.html`):
```html
<section class="hero-section">
  <div class="hero-content">
    <h1 class="hero-title">Every child deserves a brighter future</h1>
    <p class="hero-desc">We work in rural communities across Gadchiroli to ensure quality education.</p>
    <a href="/frontend/pages/donation/donation.html" class="hero-btn">Donate Now</a>
  </div>
  <div class="hero-image-wrap">
    <img src="/frontend/assets/image/hero-banner.jpg" alt="Children learning" class="hero-img" />
  </div>
</section>
```

#### After (`frontend/component/index/hero/hero.html`):
```html
<section class="hero-section">
  <div class="hero-content">
    <h1 class="hero-title" data-cms="title" data-cms-label="Hero Headline">Every child deserves a brighter future</h1>
    <p class="hero-desc" data-cms="description" data-cms-label="Hero Paragraph">We work in rural communities across Gadchiroli to ensure quality education.</p>
    <a href="/frontend/pages/donation/donation.html" class="hero-btn" data-cms="ctaText" data-cms-label="Button Text">Donate Now</a>
  </div>
  <div class="hero-image-wrap">
    <img src="/frontend/assets/image/hero-banner.jpg" alt="Children learning" class="hero-img" data-cms="bannerImage" data-cms-label="Hero Banner Image" />
  </div>
</section>
```

### 5.3 Automated Scanning Tool (`cmsScan.js`)
To avoid manually writing tags in dozens of component files, we will create `admin-panel/backend/scripts/cmsScan.js`:
- Runs via `node scripts/cmsScan.js <path-to-file>`.
- Scans `<h1>`-`<h6>`, `<p>`, `<span>`, `<a>`, and `<img>` tags.
- Proposes semantic `data-cms` keys (e.g. `title`, `statValue`, `cardDescription`).
- Supports `--write` flag to safely add the proposed attributes into the component file automatically.

---

## 6. End-to-End Workflow Diagram

```
[ Admin in Browser ]
        │
        ▼ 1. Clicks "Edit Content" on a section card (e.g., Hero Banner of About Us)
[ contentModal.js ]
        │
        ▼ 2. GET /api/v1/content/about-us/hero
[ content.controller.js ]
        │
        ▼ 3. content.service.getSectionFields("about-us", "hero")
[ pages.registry.js ] ➔ Resolves file: "component/aboutUs/hero/hero.html"
        │
        ▼ 4. siteFs.readComponentHtml()
[ htmlContent.provider.js ] ➔ parse5 extracts [data-cms] nodes, values & character offsets
        │
        ▼ 5. Returns JSON { fields: [...], etag: "a1b2c3d4..." }
[ Admin Modal Form Renders ] ➔ Shows input fields for Title, Subtitle, Image, etc.
        │
        │ Admin modifies text and clicks "Save Changes"
        ▼
[ content.api.saveContent() ] ➔ PUT /api/v1/content/about-us/hero with { fields: {...}, ifMatch: "a1b2c3d4..." }
        │
        ▼ 6. content.controller.saveSectionContent()
[ content.service.saveSectionFields() ]
        ├── A. Acquire file lock (lock.provider.js)
        ├── B. Read file & verify ETag matches (concurrency guard)
        ├── C. Create snapshot backup in backups/content/ (backup.provider.js)
        ├── D. Sanitize rich text inputs (sanitizer.provider.js)
        ├── E. Compute byte replacements & patch HTML (htmlContent.provider.js)
        ├── F. Atomic write to disk (siteFs.provider.js)
        ├── G. Record audit entry in Supabase (auditLog.repository.js)
        └── H. Release file lock
        │
        ▼ 7. Returns HTTP 200 { success: true, message: "Saved" }
[ Toast Notification ] ➔ "Content updated successfully! Changes are live on your site."
        │
        ▼
[ Public Website Visitor ]
Refreshes or visits the page ➔ componentLoader.js fetches updated hero.html ➔ Updated content displays!
```

---

## 7. Step-by-Step Implementation Roadmap

When we proceed to implementation, the changes will be carried out in these sequential phases:

### Phase 1: Backend Foundation & Providers
1. Create `backend/src/constants/fieldTypes.js`.
2. Create `backend/src/utils/hash.js`.
3. Create `backend/src/providers/siteFs.provider.js` (sandboxed file system read/atomic write).
4. Create `backend/src/providers/sanitizer.provider.js` (rich-text tag stripper).
5. Create `backend/src/providers/lock.provider.js` (per-file mutex).
6. Create `backend/src/providers/backup.provider.js` (pre-save file backups).
7. Create `backend/src/providers/htmlContent.provider.js` (parse5 extractor and in-place patcher).

### Phase 2: Backend Content API
1. Create `backend/src/validators/content.validator.js`.
2. Create `backend/src/services/content.service.js`.
3. Create `backend/src/controllers/content.controller.js`.
4. Create `backend/src/routes/content.routes.js`.
5. Mount the new routes in `backend/src/routes/index.js` under `/content`.
6. Test API endpoints via curl/PowerShell (`GET` and `PUT`).

### Phase 3: Frontend Content Editor Modal
1. Create `frontend/js/api/content.api.js`.
2. Create `frontend/css/editor.css` and `frontend/css/toast.css`.
3. Create `frontend/js/components/toast.js`.
4. Create `frontend/js/components/contentModal.js`.
5. Update `frontend/js/views/pageEditor.js` to attach click handlers on all `[data-action="edit-section"]` buttons.
6. Link `editor.css` and `toast.css` in `frontend/pages/app.html`.

### Phase 4: Tagging Website Components with `data-cms`
1. Create `backend/scripts/cmsScan.js` helper tool.
2. Tag components in `frontend/component/` starting with Home Page (`hero`, `aboutMiam`, `coreBelief`, etc.).
3. Incrementally tag Program and About Us components.

### Phase 5: Verification & End-to-End Testing
1. Log into Admin Panel at `http://localhost:5000/admin/pages/app.html`.
2. Navigate to **Home Page** in the sidebar.
3. Click **"Edit Content"** on the **Hero Banner** section.
4. Verify the modal opens and displays all fields with current text and images.
5. Change the headline text and click **"Save Changes"**.
6. Verify the success toast appears.
7. Open the live website at `http://localhost:5000/frontend/pages/index/index.html`.
8. Confirm the new headline appears on the website immediately!
9. Test rollback and verify that the HTML file structure, classes, and scripts remain intact.

---

## 8. Single-Step Undo: Last-Change Backup Only

Per the requirement, the system does **not** store an endless history of revisions. Instead, it maintains **only a single backup: the file exactly as it was before the last change was made.**

### 8.1 How the Single-Slot Backup Works
1. **Pre-Change Snapshot:** When an admin saves edits to a section (e.g., `hero.html`):
   - The backend checks if a current version of `hero.html` exists on disk.
   - It saves that content to a single designated backup file:  
     `admin-panel/backend/backups/content/<pageId>_<sectionId>.previous.html`
   - It overwrites any older backup for that section.
   - Metadata is recorded (timestamp of the previous state, admin email, sha256 checksum).
2. **Only One Previous Version Stored:** At any time, each section has at most **one** previous version—the exact state before the last edit.

```
[ Active Component HTML ]  ──(When admin saves)──►  [ <pageId>_<sectionId>.previous.html ]
 (Now has latest text)                               (Stores only the pre-edit state)
```

### 8.2 "Undo Last Change" Button in Admin UI
On each section card in the Admin Panel, the interface provides a dedicated **"Undo Last Change"** action:

```
┌──────────────────────────────────────────────────────────┐
│  #1 Hero Banner                                          │
│  component/index/hero/hero.html                          │
│                                                          │
│  [ ✎ Edit Content ]        [ ↶ Undo Last Change ]        │
└──────────────────────────────────────────────────────────┘
```

- **Enabled State:** If a `.previous.html` backup exists for this section, the `↶ Undo Last Change` button is active.
- **Disabled State:** If no changes have been made yet (or if undo has already been executed), the button is disabled.

### 8.3 The Undo Action Flow
1. **Admin clicks `↶ Undo Last Change`:**
   - A confirmation dialog appears:  
     *"Are you sure you want to revert this section to the state before your last edit?"*
2. **Admin confirms:**
   - Frontend calls `POST /api/v1/content/:pageId/:sectionId/undo`.
   - Backend acquires the file lock.
   - Backend reads `<pageId>_<sectionId>.previous.html`.
   - Backend atomically overwrites the active component file (`component/index/hero/hero.html`) with the backup content.
   - Backend deletes the `.previous.html` file (or flags it as restored).
   - Backend logs the undo action to the audit log.
   - Backend releases the lock and returns HTTP 200 `{ success: true, message: "Reverted to previous version" }`.
3. **Live Website Update:**
   - The website's component file is now back to its previous content. Any visitor or refresh sees the restored state immediately.
4. **Toast Notification:**
   - Admin panel displays: `Toast.info("Changes undone! Section reverted to previous state.")`
   - The `Undo Last Change` button becomes disabled.

### 8.4 Benefits of the Single-Slot Undo Model
- **No Disk or Database Bloat:** Zero accumulating files or bloated tables over time.
- **Clear & Simple for Admins:** No confusion over dozens of dates or versions; just a straightforward "Undo" button right where they need it.
- **Instant Recovery:** Fixes mistakes immediately with a single click.
- **Git Safety Net:** Developers still have the complete multi-year Git commit history if deep archival recovery is ever needed.

---

## 9. Step-by-Step Implementation Roadmap

When we proceed to implementation, the changes will be carried out in these sequential phases:

### Phase 1: Backend Foundation & Providers (Completed)
- [x] Create `backend/src/constants/fieldTypes.js`.
- [x] Create `backend/src/utils/hash.js`.
- [x] Create `backend/src/providers/siteFs.provider.js` (sandboxed file system read/atomic write).
- [x] Create `backend/src/providers/sanitizer.provider.js` (rich-text tag stripper).
- [x] Create `backend/src/providers/lock.provider.js` (per-file mutex with `withLock`).
- [x] Create `backend/src/providers/backup.provider.js` (single-slot pre-save file & database backups).
- [x] Create `backend/src/providers/htmlContent.provider.js` (parse5 extractor and in-place patcher).

### Phase 2: Backend Content & Undo API (Completed)
- [x] Create `backend/src/validators/content.validator.js`.
- [x] Create `backend/src/services/content.service.js` with `saveSectionFields` and `undoLastChange`.
- [x] Create `backend/src/controllers/content.controller.js` with `saveSectionContent` and `undoSectionContent`.
- [x] Create `backend/src/routes/content.routes.js` with `GET /:pageId/:sectionId`, `PUT /:pageId/:sectionId`, and `POST /:pageId/:sectionId/undo`.
- [x] Mount the routes in `backend/src/routes/index.js` under `/content`.
- [x] Test and verify API endpoints.

### Phase 3: Frontend Content Editor & Undo Action (Completed)
- [x] Create `frontend/js/api/content.api.js` (including `getContent`, `saveContent`, and `undoContent`).
- [x] Create `frontend/css/editor.css` and `frontend/css/toast.css`.
- [x] Create `frontend/js/components/toast.js`.
- [x] Create `frontend/js/components/contentModal.js` (field inputs, validation, character counters, image preview).
- [x] Update `frontend/js/views/pageEditor.js` to render the `↶ Undo Last Change` button on section cards and attach click handlers.
- [x] Link `editor.css` and `toast.css` in `frontend/pages/app.html`.

### Phase 4: Tagging Website Components with `data-cms` (In Progress)
- [x] Tag Home Page components: `hero.html` (`kicker`, `headline`, `desc`).
- [x] Tag Home Page components: `aboutmiam.html` (`about-img`, `heading`, `para1`, `para2`).
- [x] Tag Home Page components: `makeDifferenceToday.html` (`eyebrow`, `heading`).
- [ ] Incrementally tag remaining sections across Programs and About Us components as needed.

### Phase 5: Verification & End-to-End Testing (Completed)
- [x] Automated end-to-end integration test executed:
  - Extracted 3 fields in `hero.html` and 4 fields in `aboutmiam.html` (including images).
  - Saved live update and verified on-disk component file modification.
  - Verified single-slot backup file creation.
  - Executed 1-click single-step undo and confirmed byte-for-byte exact restoration of original HTML.
  - Verified backup slot cleared upon consumption.
- [x] Frontend shell serving verified at `http://localhost:5000/admin/pages/app.html` with HTTP 200.

---

## 10. Summary of Guarantees

- **Zero Risk to Public Website:** The website remains 100% static HTML/CSS/JS. No database queries or runtime CMS dependencies are required on the public site.
- **Instant Reflection:** Changes saved in the admin panel are written straight to the component HTML files loaded by `componentLoader.js`.
- **Integrity Preserved:** Formatting, comments, and JavaScript inside component files are preserved byte-for-byte using surgical character range patching.
- **Fail-Safe Operation & Mistake Recovery:** Automatic pre-save backups, 1-click rollbacks, file locks, atomic writes, ETag conflict detection, and Git history ensure that no mistake is ever permanent.

