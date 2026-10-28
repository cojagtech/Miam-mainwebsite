# Mïam Admin Panel — Implementation Plan

An admin panel that lets non-developers change the **text and images** on the Mïam Charitable Trust website without touching code.

- **Frontend:** plain HTML / CSS / JavaScript (ES modules, no framework, no build step), the same as the main site.
- **Backend:** PHP 8.2+ without a framework or Composer, layered as routes → controllers → services → repositories / providers (`admin-panel/backend/`).
- **Database:** MySQL 5.7+ (the hosting account's own) for the admin panel's own data: accounts, login codes, audit log, version history, rate limits. Site content stays in the site's HTML files. Schema and setup are in `admin-panel/database/` (see its README).
- **Hosting:** the website's cPanel account (PHP 8.3, MySQL 5.7). Step by step: `server-setup.md`.
- **Location:** `admin-panel/` at the repo root, next to the public site in `frontend/`.

> **Backend history.** The backend was first built with Node.js 20 / Express 5 and Supabase; that version is kept in `admin-panel/backend-node/` for reference. The production host has no Node.js and blocks outgoing database ports, so on 2026-10-24 the backend was rewritten in PHP with MySQL, with the same API, behaviour and safety checks (`backend-php-plan.md`). The admin UI didn't change.

---

## 1. Scope

**In scope**

1. A login-protected admin panel with **email OTP sign-up and login** (no passwords). ✅ built (§6.1)
2. A sidebar that mirrors the site navbar: same order, same dropdown groups, and sub-pages nested under their parents.
3. For each page, a list of its sections (hero, about, impact…) and for each section, its editable **text** and **images**.
4. Saving writes the change straight into the site's HTML files, so the public site needs **no runtime change** and stays fully static.
5. Image upload with resizing and compression.
6. A backup before every write and one-click restore.
7. A simple change log of who changed what and when.

**Out of scope**

- Payments, donation forms and donation data.
- Link URLs, the navbar itself, and adding, removing or reordering sections, pages or list items. These stay developer tasks.
- Blog posts (`blogs.json`), since that content is JSON, not HTML.
- Per-page permissions. Roles are `super_admin`, `admin` and `unauthorized` (§6.2); every admin can edit every page.

---

## 2. Core decision: how the admin edits a static site

The public site is static HTML fragments loaded by `frontend/js/componentLoader.js`. The content sits directly in files such as `frontend/component/index/hero/hero.html`.

### Chosen approach: tag editable elements and patch them in place

1. **One-time tagging.** Each element the admin should be able to edit gets a `data-cms` attribute in the site's component HTML:

   ```html
   <h1 data-cms="title">Every child deserves a chance</h1>
   <p data-cms="subtitle">We work in <strong>Gadchiroli</strong>…</p>
   <img data-cms="image" src="/frontend/assets/image/heroImg.jpg" alt="Children at school" />
   ```

   The attribute does nothing in the browser, so the site looks and behaves exactly the same.

2. **Read.** The backend parses the file with its own HTML5 parser (`Providers/Html/HtmlParser.php`), which reports the exact position of every tag and attribute, finds every `[data-cms]` element and returns them as typed fields. It reproduces the tree and positions of **parse5**, which the Node version used; `backend/tests/compare/` checks the two agree.
3. **Write.** On save, the backend replaces **only the exact byte ranges** of the changed elements (their inner content, or an image's `src` / `alt`). Everything else in the file stays byte-for-byte identical: formatting, comments, inline scripts. That keeps git diffs small and readable.

**Why not the alternatives**

| Option | Why it was rejected |
|---|---|
| Move all content into JSON and make the site render from it | Means rewriting about 500 component files and their JS. The site would need JS to show any text, which hurts SEO and adds risk. |
| Re-serialise the whole file (cheerio, jsdom, PHP's DOMDocument) | Reformats the entire file on each save, which causes noisy diffs and can break inline scripts. |
| Guess editable elements from position (CSS paths) without tags | Breaks silently as soon as a developer changes the markup. |

A `cmsScan` script (not built yet) would propose `data-cms` tags for a component (headings, paragraphs, list items, button labels, images) so tagging about 500 files isn't done by hand. A developer reviews the output and applies it with `--write`.

### `data-cms` conventions

| Attribute | Required | Meaning |
|---|---|---|
| `data-cms="<key>"` | yes | Field key, **unique within the file**, camelCase (`title`, `card1Text`, `stat3Value`). |
| `data-cms-type` | no | `text`, `richtext`, `image` or `bgimage`. Normally worked out automatically (below). |
| `data-cms-label` | no | Friendly label shown in the admin, e.g. "Hero headline". If missing, the key is turned into a label. |
| `data-cms-max` | no | Max text length, which the validator enforces. |

### Field types

| Type | Used for | Editable parts | Picked automatically when |
|---|---|---|---|
| `text` | headings, labels, numbers, button text | plain text: shown to the admin with entities decoded (`&amp;` → `&`), whitespace collapsed; escaped again on save | the element has only text inside |
| `richtext` | elements that contain tags (bold, line breaks, accent `<span class>`, icon spans, links) | HTML, cleaned by an allow-list on save: `strong b em i u br span a small sup sub`, keeping `class`, safe `style`, `title`, `id`, `data-*` and safe `href`. Unknown tags are unwrapped; `script`/`svg`/embeds are dropped. (`id` and `data-*` are kept because page scripts find elements by them, e.g. the donation amount; the Node version dropped them.) | the element has any child element, or `data-cms-type="richtext"` |
| `image` | `<img>` | `src`, `alt` (attribute added if missing) | the element is an `img` |
| `bgimage` | sections whose picture is set with `style="background-image:url(…)"` | the image URL | the element's `style` has `background(-image): url(…)` |

`richtext` exists so that editing a paragraph keeps its existing formatting and icons. It isn't a general HTML editor.

**How a save stays safe** (`Providers/HtmlContent.php`, `Services/ContentService.php`):
- Only fields whose value actually changed are rewritten. The editor sends only changed fields, and the server drops any that are equal to the current value.
- The original whitespace around a field's content is kept.
- After patching, the file is parsed again. Every field must still exist and every untouched field must have exactly its old value; otherwise nothing is written (422).
- An element that wraps another `[data-cms]` element is not offered for editing. Rewriting it would rewrite the inner field too.

A simulation that edits each of the 1,417 tagged fields once (2026-10-22) changed no other field, saved every value exactly as typed, and lost no classes, styles or links. The PHP engine produces byte-identical results to the Node engine for all 1,417 fields and 18,000 random malformed fragments (2026-10-24), apart from the intended `id` / `data-*` difference.

### Tagging rules

1. **One field = one element.** Put `data-cms` on the element whose content is the text. Don't put it on a wrapper that also contains other fields.
2. **Keep icons outside the field when you can.** An icon `<span class="material-icons-outlined">` inside a rich-text field survives editing, but an admin can still delete it. `<svg>` is **never** kept, so always leave SVGs outside:

   ```html
   <!-- before: the SVG would be lost on save -->
   <span class="hero__eyebrow" data-cms="eyebrow"><svg>…</svg> Turning Sundays into a Celebration</span>

   <!-- after -->
   <span class="hero__eyebrow"><svg>…</svg> <span data-cms="eyebrow">Turning Sundays into a Celebration</span></span>
   ```
3. Keys are unique within a file. Give a `data-cms-label` that an editor understands ("Hero headline", not "h1-2").
4. Image paths should start with `/frontend/assets/` (lowercase; Linux servers are case-sensitive).

**Example:**

```html
<h1 class="hero-title" data-cms="title" data-cms-label="Hero Headline">Every child deserves a brighter future</h1>
<p class="hero-desc" data-cms="description" data-cms-label="Hero Paragraph">We work in rural communities across Gadchiroli…</p>
<a href="/frontend/pages/donation/donation.html" class="hero-btn" data-cms="ctaText" data-cms-label="Button Text">Donate Now</a>
<img src="/frontend/assets/image/hero-banner.jpg" alt="Children learning" data-cms="bannerImage" data-cms-label="Hero Banner Image" />
```

---

## 3. Architecture

```
┌─────────────────────────────┐        HTTPS / JSON + httpOnly cookie
│  admin-panel/frontend       │ ───────────────────────────────────────┐
│  (static HTML/CSS/JS,       │                                        ▼
│   served at /admin/)        │                          ┌───────────────────────────┐
│  sidebar · editor · history │                          │  admin-panel/backend (PHP)│
└─────────────────────────────┘                          │  /api/v1                  │
                                                         │                           │
┌─────────────────────────────┐   reads/writes files     │  routes → controllers     │
│  public site  /frontend     │ ◀─────────────────────── │   → services → registry   │
│  (unchanged static site)    │   (sandboxed SITE_ROOT)   │   → providers (SiteFs,    │
└─────────────────────────────┘                          │     HtmlParser, FileLock) │
                                                         └─────────────┬─────────────┘
                                                                       ▼ PDO (localhost)
                                                         ┌───────────────────────────┐
                                                         │  MySQL                    │
                                                         │    miam_admins,           │
                                                         │    miam_otp_codes,        │
                                                         │    miam_audit_log,        │
                                                         │    miam_content_backups,  │
                                                         │    miam_rate_limits       │
                                                         └───────────────────────────┘
```

- **Site content** stays in the site's HTML files, which remain the single source of truth.
- **Admin data** lives in MySQL (§6).
- The backend can only write inside `SITE_ROOT`, and only to files listed in the page registry (§5).
- On cPanel, PHP runs per request through a 2-file stub in the admin subdomain's web folder; the code, `.env` and logs live outside every web folder (`server-setup.md` §0).

---

## 4. Directory structure

```
admin-panel/
├── implementation.md                   this file
├── backend-php-plan.md                 why and how the backend moved to PHP
├── pending-fixes.md                    to-do list with IDs (A1…G7)
├── server-setup.md                     production setup on cPanel
├── xampp-test.md                       local rehearsal in the production layout
│
├── database/
│   ├── README.md                       schema, setup, schema changes, backups
│   ├── migrations-mysql/0001_init.sql  all tables (PHP backend)
│   └── migrations/                     Postgres files of the Node version
│
├── backend/                            PHP backend (see backend/README.md)
│   ├── public/index.php                front controller (+ .htaccess for a local vhost)
│   ├── dev-router.php, start-dev.bat   local development with php -S on :5000
│   ├── bin/                            migrate.php · super-admin.php · cleanup.php
│   ├── registry/pages.json             sidebar tree + page → section → file (§5)
│   ├── lib/PHPMailer/                  vendored SMTP library
│   ├── storage/                        logs/ and locks/ (not in git)
│   ├── tests/compare/                  Node-vs-PHP content engine checks (§13)
│   └── src/
│       ├── bootstrap.php, Kernel.php, Routes.php, Config.php
│       ├── Http/                       Request, Response, Router, ApiError, ErrorHandler, StaticFiles
│       ├── Middleware/                 Cors, OriginCheck, RateLimit, Authenticate, Authorize, Validate, SecurityHeaders
│       ├── Controllers/                Health, Auth, Access, Pages, Content
│       ├── Services/                   Auth, Otp, Token, Access, Page, Content, Migration, Cleanup
│       ├── Repositories/               Admins, OtpCodes, AuditLog, ContentBackups, Migrations, RateLimits (only files with SQL)
│       ├── Providers/                  Database, Mail, SiteFs, FileLock, HtmlContent, Sanitizer, Html/HtmlParser
│       ├── Validation/                 Schema (small Joi-like validator), Auth/Access/Content rules, ContentFields
│       ├── Constants/                  HttpStatus, Messages, ErrorCodes, Roles, Auth, FieldTypes
│       └── Support/                    Logger, Paths, Time, Uuid, SessionCookie, SiteUrl
│
├── backend-node/                       the original Node.js / Express backend (reference only)
│
├── deploy/
│   ├── package-admin.ps1               builds miam-admin.zip for upload
│   ├── cpanel-admin-web/               index.php + .htaccess for the admin subdomain's web folder
│   └── ecosystem.config.cjs, nginx.conf.example   Node version on a VPS (not used)
│
└── frontend/                           admin UI (unchanged by the PHP move)
    ├── index.html                      redirects to pages/login.html
    ├── pages/                          login.html, app.html (topbar + sidebar + <main>)
    ├── components/                     sidebar.html
    ├── css/                            tokens, base, layout, sidebar, editor, auth, access, toast
    └── js/
        ├── main.js, login.js           entry points
        ├── config/config.js            API address from the page's own URL
        ├── core/                       authGuard.js, site.js (website address from /auth/me)
        ├── api/                        http.js, auth, access, pages, content
        ├── services/session.service.js idle logout + keep-alive
        ├── components/                 sidebar.js, contentModal.js, historyModal.js, toast.js
        ├── views/                      pageEditor.js, accessRequests.view.js
        └── utils/                      dom.js, escapeHtml.js
```

**Rules for each layer**

| Layer | May use | Must not |
|---|---|---|
| routes | middlewares, controllers | contain logic |
| controllers | services, `Response::api` | touch the file system or contain business rules |
| services | registry, repositories, providers, other services | read the request or build responses |
| repositories | `Database` | contain business rules |
| providers | PHP functions and extensions (PDO, files, PHPMailer) | know about HTTP |

---

## 5. Sidebar and page registry

The registry is a list of every page and the site files it's built from. It serves three purposes:

1. **Builds the sidebar:** navbar order, dropdown groups, nested sub-pages, labels and icons.
2. **Links each page to its files.** Each site page is a shell plus 10–15 component files loaded at runtime. The registry records which file is behind each section.
3. **Acts as the allow-list.** The backend only writes to files listed here.

It lives in `backend/registry/pages.json` (converted from the Node version's `pages.registry.js` on 2026-10-24, fixing three file paths whose letter case didn't match the real folders, a duplicated Community Festival section and an Animal Welfare section pointing at a component the page doesn't load). A `buildRegistry` script that drafts entries from the navbar and the pages' `loadComponent(...)` calls is not built yet; entries are edited by hand and reviewed.

The sidebar is served by `GET /api/v1/pages/tree`:

```
▸ Site-wide
    Header (logo, navbar text)      layout/header/header.html
    Footer                          layout/footer/footer.html
    "Make a difference today" CTA   common/makeDifferenceToday/…
  Home                              pages/index
  About Us                          pages/aboutUs
▾ Programs
  ▾ Environment                     pages/program/environment
      Human–Animal Coexistence      …/environment/HumanAnimal
      Green Gadchiroli              …/environment/greenGadchiroli
      Har Angan Fal Ka Ped          …/environment/harAnganFalKaPed
  ▾ Women Empowerment & Livelihoods …/womenEmpowermentAndLivelihood
      Skill Development & Livelihood …/skillDevelopmentLivelihood
  ▾ Child Education & Youth Dev.    …/educationYouthDevelopment
    ▾ Career Academy                …/careerAcademy
        Library                     …/careerAcademy/library
        Mïam Academy                …/careerAcademy/miamAcademy
      Sponsorship                   …/sponsorship
    ▾ Zilla Parishad                …/zillaParishad
        Promise to Childhood        …/zillaParishad/promiseToChildhood
        Sunday Funday               …/zillaParishad/sundayFunday
    Community                       pages/program/community
    Animal Welfare                  pages/program/animalWelfare
    Awareness                       pages/program/awareness
    Donate Us                       pages/donation          (text and images only)
  Impact                            pages/impact
▾ Get Involved
    Fundraising                     pages/fundraising
    Partnerships                    pages/partnership
    Volunteer                       (no page yet)
    Support Entrepreneurship        (no page yet)
▾ Media
    Photo Gallery                   pages/gallery
    Video Gallery                   pages/videogallery
    News & Updates                  pages/news
    Publications & Downloads        (no page yet)
    Blogs                           (not editable here: content is JSON)
▾ Contact Us
    Contact Information / Get In Touch / Office Locations   (anchors, edited under Footer)
  Donate Now (button)               pages/donationHeader    (text and images only)
▸ Campaigns (not in navbar)
    Gaushala                        pages/campaign1/gaushala
    Campaign 2                      pages/campaign2
──────────
  Change history
```

Navbar entries with no editable page behind them appear greyed out with a short note, so the sidebar still matches the navbar exactly.

**Registry entry format**

```js
{
  id: "education-career-academy",
  label: "Career Academy",
  icon: "school",                                   // Material Icons Outlined name, same as the navbar
  page: "pages/program/educationYouthDevelopment/careerAcademy/careerAcademy.html",
  previewUrl: "/frontend/pages/program/educationYouthDevelopment/careerAcademy/careerAcademy.html",
  sections: [
    { id: "hero", label: "Hero", file: "component/program/careerAcademy/hero/hero.html" },
    // … in the same order as the placeholders in the page
  ],
  children: [ /* nested pages */ ],
}
```

`backend/tests/compare/compare.mjs` reads every registry file, so a missing file or a broken tag shows up there; a dedicated `cmsVerify` check is not built yet.

---

## 6. Admin data (MySQL)

Full schema and setup: [`database/README.md`](database/README.md). Migrations: `database/migrations-mysql/*.sql`, applied with `php bin/migrate.php`.

| Need | Where it lives |
|---|---|
| Admin accounts | `miam_admins`, created by the sign-up flow (§6.1). No passwords are stored. |
| Pending OTP codes | `miam_otp_codes`, holding the HMAC of each code plus expiry, attempts and sent time. Used codes are deleted immediately; the hourly cleanup removes expired ones. |
| Version history / restore | `miam_content_backups`: one row per save or restore with the **full file content before the change**. Only the newest **10** per file are kept (`BACKUP_KEEP`). A restore also takes a slot, so it can be undone too. Trimmed after every save and by the hourly cleanup. |
| Change log | `miam_audit_log`: sign-up, login, logout, role changes (`access.role_change`), content saves and restores (`content.update` / `content.restore` with page, section, file and keys in `details`). Entries are deleted after **15 days** (`AUDIT_RETENTION_DAYS`) by the hourly cleanup. |
| Rate limits | `miam_rate_limits`: per-IP counters in 15-minute windows (PHP keeps nothing between requests, unlike the Node process). |
| Login session | signed JWT (HS256) in an httpOnly **browser-session** cookie `miam_admin`, not stored in the database. See §6.3 for when a new code is needed. Deleting an admin's row, or revoking their role, ends their session on their next request. |

**How the backend talks to the database**

- `Providers/Database.php`: one PDO connection per request (utf8mb4, UTC, strict SQL mode) with `run`, `one`, `all` and `transaction`.
- `Repositories/*.php`: the only files with SQL. Services call repositories and never write SQL.
- Every check-and-change on login codes runs in a transaction with a row lock (`SELECT … FOR UPDATE`), so two requests at once can't both pass the resend cooldown or use one code twice. (MySQL 5.7 has no `RETURNING`, which the Postgres version's single statements relied on.)
- Every API request except `/health` checks that no migration is pending or edited (cached, so it costs nothing normally) and answers 503 otherwise, like the Node version refused to start.
- If the database goes down, requests get **503 "The database is not reachable right now"** and `/health` reports `database: "down"`.

**Ownership:** the database belongs to the hosting account, so there's no separate service to hand over to the client.

### 6.1 Authentication: email OTP (built)

No passwords. Both sign-up and login work by emailing a 6-digit code.

```
Sign-up:  name + email ─▶ POST /auth/signup/request-otp ─▶ email with code
                          ├─ email already registered → 409 "User already exists"
                          └─ email not on SIGNUP_ALLOWED_EMAILS → 403
          email + code ─▶ POST /auth/signup/verify ─▶ account created as `unauthorized` (201),
                          NOT logged in; the page redirects to the public website (`redirectTo`)

Login:    email ─▶ POST /auth/login/request-otp ─▶ email with code
                   ├─ no account → 404 "No account found for this email"
                   └─ role unauthorized → 403 ACCESS_PENDING (no code sent)
          email + code ─▶ POST /auth/login/verify ─▶ logged in (200)
```

- **Who can sign up:** `SIGNUP_ALLOWED_EMAILS` holds a comma list of exact emails and/or `@domain.com` entries. Empty means sign-up is off, and `*` means anyone. `*` is refused in production. Sign-up only creates a request; nobody gets access until the super admin approves it (§6.2).
- **Codes:** 6 digits from `crypto.randomInt`. Only an HMAC-SHA256 (keyed with `JWT_SECRET`) is kept, and it's compared in constant time. A code is single-use and tied to one purpose (`signup` or `login`) and one email, so a login code can't finish a sign-up. It expires after `OTP_TTL_MINUTES` (10). After `OTP_MAX_ATTEMPTS` (5) wrong tries it is destroyed. A new code can't be requested during `OTP_RESEND_SECONDS` (60), and the API returns 429 with `retryAfter`. If the email fails to send, the code is withdrawn so the user can retry at once.
- **Rate limits per IP per 15 min:** `OTP_REQUEST_LIMIT` (5) code requests and `OTP_VERIFY_LIMIT` (10) verify attempts, on top of the general API limit.
- **Emails are normalised** (trimmed, lowercased) by the validator, so `Ridam@X.com` and `ridam@x.com` are the same account.
- **Race safety:** the unique key on `miam_admins.email` makes the final decision (a duplicate insert becomes 409 "User already exists"), so two sign-ups for one email can't both succeed.
- **Email delivery:** `MAIL_TRANSPORT=smtp` uses PHPMailer and is required in production. `console` writes the code to the log (and the `start-dev.bat` window) for local development.
- **Trade-off, accepted on purpose:** "User already exists" and "No account found" tell a visitor whether an email is registered. That's fine for a small internal admin panel, and the rate limits keep it from being used for bulk checks.

### 6.2 Roles and Access Requests (built)

The role is stored in `miam_admins.role` and loaded from the database on every request. A change takes effect on the person's very next request; there's no need to wait for their login to expire.

| Role | Who | Can |
|---|---|---|
| `super_admin` | exactly **one** (enforced by a unique index on a generated column) | everything an admin can, plus **Access Requests** |
| `admin` | approved team members | log in, edit website content |
| `unauthorized` | everyone who signs up, until approved; or an admin whose access was revoked | nothing: can't log in. An open session is ended on its next request (401 ACCESS_PENDING). |

- **Setting the super admin** (server only, never through the UI): the person signs up first, then on the server run `php bin/super-admin.php <email>`. Running it again with another email moves the role; the previous super admin becomes an admin.
- **Access Requests** is the super admin's screen: the topbar icon `admin_panel_settings` with a red badge showing how many requests are pending, route `#/access-requests`. It has two tabs:
  - **Pending requests**: *Approve as admin*
  - **Admins**: *Revoke access*, which asks for confirmation
- The super admin's own role can't be changed from the UI or API (400), and `super_admin` can't be assigned through the API (422).
- Every role change is written to `audit_log` as `access.role_change` with `{ accountId, accountEmail, from, to }`.
- Accounts that existed before roles were added were set to `admin`.

**Code:**
- backend:
  - `Constants/Roles.php`
  - `Middleware/Authorize.php` (`Authorize::roles(...)`); `Authenticate` also rejects `unauthorized`
  - `Routes.php` (`/access`), `Controllers/AccessController.php`, `Services/AccessService.php`, `Validation/AccessRules.php`
  - `bin/super-admin.php`
- frontend: `js/api/access.api.js`, `js/views/accessRequests.view.js`, `css/access.css`, `main.js` (route + topbar icon), `login.js` (sign-up redirect, pending message)


### 6.3 When a new email code is needed (built)

An admin has to verify with a fresh email code when:

| Trigger | How |
|---|---|
| The **browser is closed** | The cookie has no `Expires` / `Max-Age`, so the browser deletes it on close. |
| **30 minutes without activity** (`SESSION_IDLE_MINUTES`) | Each token expires 30 min after it was issued. `Authenticate` re-issues it on every successful request, so it only runs out when idle. In the browser, `js/services/session.service.js` sends the user to the login page (`?reason=idle`) after 30 min with no clicks, typing or scrolling. While they *are* active but not saving (e.g. typing a long text in the content dialog), it renews the session in the background every 5 min. |
| **12 hours after entering the code**, even if active (`SESSION_MAX_HOURS`) | The token carries `authTime` (when the code was entered). Renewal keeps it, and `TokenService::verify` rejects tokens older than the limit. |
| **Logout** or **access revoked** | The cookie is cleared, or the role check fails on the next request. |

The login page explains why the person is there (`?reason=idle|ended|revoked|logout`).

Note: browsers set to *"Continue where you left off"* may restore browser-session cookies after a restart. The 30-minute idle limit still applies, so a session left overnight is always over.

---

## 7. Backend design

### 7.1 Response format

```jsonc
// success
{ "success": true, "statusCode": 200, "message": "OK", "data": { … } }
// error
{ "success": false, "statusCode": 422, "message": "Validation failed",
  "errors": [{ "path": "changes.title", "message": "Max 120 characters" }], "requestId": "…" }
```

`ApiError(statusCode, message, errors, details)` is thrown anywhere and turned into JSON by `Http/ErrorHandler.php`. Invalid JSON is 400, a body over 1 MB is 413, validation is 422, a database outage is 503, anything unexpected is 500 (with a stack trace only in development).

### 7.2 Request flow (`Kernel.php`)

1. Request id (`x-request-id`)
2. `/frontend/…`: the public site, served only when `SITE_URL` is empty (local previews), without the admin's CSP
3. Security headers on everything else (the helmet set of the Node version, with `SITE_URL` allowed for images and the preview frame)
4. `/admin/…`: the admin UI (static files); `/` redirects to `/admin/`
5. `/api/v1/…`: JSON body parsed (1 MB limit) → CORS (only `CORS_ORIGIN`, plus any localhost port in development) → general rate limit → origin check → schema check → route (per route: `Authenticate`, `Authorize`, `RateLimit`, `Validate`)
6. 404 for anything else; every exception becomes the JSON error format; one log line per request

### 7.3 API endpoints (`/api/v1`)

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/health` | public | liveness + database status (503 if the database is down) ✅ |
| POST | `/auth/signup/request-otp` | public, rate limited | `{ name, email }` → emails a code; 409 if the email exists, 403 if not allowed ✅ |
| POST | `/auth/signup/verify` | public, rate limited | `{ email, otp }` → creates the account, sets the cookie (201) ✅ |
| POST | `/auth/login/request-otp` | public, rate limited | `{ email }` → emails a code; 404 if no account ✅ |
| POST | `/auth/login/verify` | public, rate limited | `{ email, otp }` → sets the cookie ✅ |
| POST | `/auth/logout` | any | clears the cookie ✅ |
| GET | `/auth/me` | logged in | current admin, including `role` ✅ |
| GET | `/access/accounts?role=unauthorized\|admin` | super admin | accounts other than the super admin, plus `pendingCount` ✅ |
| GET | `/access/pending-count` | super admin | number of pending requests (topbar badge) ✅ |
| PATCH | `/access/accounts/:id/role` | super admin | `{ role: "admin" \| "unauthorized" }` → approve / revoke ✅ |
| GET | `/pages/tree` | logged in | sidebar tree ✅ |
| GET | `/pages/:pageId` | logged in | page details + sections + preview URL ✅ |
| GET | `/content/:pageId/:sectionId` | logged in | fields of one section, `etag`, `historyCount` ✅ |
| PATCH | `/content/:pageId/:sectionId` | logged in | `{ updates: { key: value }, ifMatch: etag }` (only changed fields) → save (§7.4) ✅ |
| GET | `/content/:pageId/:sectionId/history` | logged in | stored versions of the section's file, newest first ✅ |
| POST | `/content/:pageId/:sectionId/history/:backupId/restore` | logged in | `{ ifMatch }` → put that version back; the current one is stored first ✅ |
| POST | `/media` | logged in | image upload → `{ url, width, height, size }` |
| GET | `/media?folder=` | logged in | browse existing site images and uploads |
| GET | `/history/log?limit=` | logged in | recent entries from `miam_admin.audit_log` for the dashboard |

### 7.4 Save pipeline (`ContentService::saveSection`) ✅

1. Look up `pageId` and `sectionId` in the registry. Return 404 if they're not in it (the registry is the allow-list of editable files).
2. `SiteFs::safeResolve(file)` refuses anything outside SITE_ROOT.
3. Take the per-file lock (`FileLock`, `flock()` on a file in `storage/locks`, so it also works across PHP processes).
4. Read the file and compute its sha256. It must equal the `ifMatch` the editor loaded, otherwise **409** ("Someone else changed this section…"). `ifMatch` is required.
5. Validate the values against the file's real fields (`Validation/ContentFields.php`):
   - unknown key: 422
   - text and rich text: non-empty string, within `data-cms-max`
   - image `src`: under `/frontend/assets/` or `https://`, with no quotes, spaces or brackets; alt text required
   - background image: same rule as image `src`
6. Drop values equal to the current ones. If nothing is left, return `saved: false` without writing.
7. `HtmlContent::patchFields` splices only the changed ranges. Text is escaped and rich text goes through the allow-list.
8. Re-parse the result: same set of fields, and every untouched field has its old value. Otherwise 422 and nothing is written.
9. Store the old file in `miam_content_backups`. If that fails, nothing is saved (503).
10. Write atomically (temp file, then rename).
11. Trim the file's history to `BACKUP_KEEP` (10) and write `miam_audit_log` (`content.update` with the changed keys). Both are best effort, because the file is already saved.
12. Return the new fields, `etag` and `historyCount`.

**Restore** (`ContentService::restoreVersion`) uses the same lock and checksum check, stores the current file as a new history entry (`action = restore`), writes the old version back, and audits `content.restore`.

### 7.5 Security checklist

- Email OTP login with no passwords. Code handling and rate limits are described in §6.1.
- The JWT goes in an **httpOnly, SameSite=Strict, Path=/api** cookie (also `Secure` in production), never in `localStorage`. Requests that change data from a browser must come from this server or a `CORS_ORIGIN` origin (`originCheck`).
- In production the backend refuses to handle requests (500, reason in the log) if `MAIL_TRANSPORT` isn't `smtp`, if `SIGNUP_ALLOWED_EMAILS` is `*`, or if `JWT_SECRET` still has the example value.
- CORS allows only the admin frontend's origin. The helmet set of security headers is sent (`Middleware/SecurityHeaders.php`).
- **Path sandbox:** only files in the registry are writable, and every path goes through `safeResolve`.
- Uploads (when built, §8): file type checked from the file's contents, not its extension. Size-limited. Re-encoding (GD) removes metadata and anything embedded. File names are generated (`<slug>-<shortHash>.<ext>`), never taken from the user.
- Text is escaped and rich text goes through the allow-list in §2, both on the server.
- Schema validation on every input (`Validation/`). Unknown keys are rejected.
- No secrets in the repo, only `.env.example`. On the server, code, `.env` and logs live outside every web folder.

---

## 8. Images

- Uploads go to `frontend/assets/uploads/<pageId>/<slug>-<hash>.<ext>`. Existing image files are **never overwritten**: a new upload gets a new name, which avoids stale browser caches and keeps old backups restorable.
- Processing (not built yet; PHP GD on the server): images larger than 1920px are scaled down to fit. JPEG quality 80 and PNG stays PNG (for logos). The same rules as `assets/image/compressimages.py`.
- The image field offers three choices: upload new, pick an image already on the site (browse `assets/image/` and `assets/uploads/`), or keep the current one. Alt text is required.
- Old images are not deleted automatically, so they stay available for restore.

---

## 9. Admin frontend

### 9.1 Shell and routing

- `pages/login.html` ✅: Log in / Sign up tabs → email (plus name for sign-up) → 6-digit code with a resend countdown. "User already exists" offers *Log in instead*, and "No account found" offers *Sign up instead*. The code is submitted automatically once 6 digits are typed or pasted. On success it redirects to `app.html`. `#signup` in the URL opens the Sign up tab.
- `pages/app.html`: topbar (logo, page search, admin name, logout), sidebar and `<main id="view">`.
- Hash router (`core/router.js`):

  | Route | View |
  |---|---|
  | `#/dashboard` | recent changes from the log, quick links |
  | `#/pages/:pageId` | page editor |
  | `#/pages/:pageId/:sectionId` | page editor with that section open |
  | `#/history` | all backups, filter by page, restore |

- `core/authGuard.js` ✅: `requireAdmin()` calls `/auth/me` and sends the user to the login page on 401. `redirectIfLoggedIn()` skips the login page when a session already exists.

### 9.2 Sidebar behaviour

- Built from `/pages/tree`, nested as deep as the tree goes. Groups expand and collapse with a chevron, the same way navbar dropdowns do.
- The active item is highlighted and its parent groups open automatically from the current route.
- Which groups are open is remembered in `localStorage` (a convenience only).
- A filter box at the top searches page labels and keeps their parents visible.
- On mobile (< 900px) the sidebar slides in from the left as a drawer with a hamburger button in the topbar.
- Keyboard: Up/Down to move, Right/Left to open/close groups, Enter to open a page. Uses `aria-expanded` and `role="tree"`.

### 9.3 Page editor

```
┌ Topbar ─────────────────────────────────────────────────────────────────┐
├ Sidebar ─┬ Programs › Environment ───────────── [Open live page ↗] ─────┤
│          │ ┌ Sections ──────────┐ ┌ Live preview (iframe) ─────────────┐ │
│          │ │ ▾ Hero             │ │                                    │ │
│          │ │   Headline  [____] │ │   (the real site page, scrolled to │ │
│          │ │   Subtitle  [____] │ │    the section being edited)       │ │
│          │ │   Image  [🖼 swap] │ │                                    │ │
│          │ │ ▸ Our approach     │ │                                    │ │
│          │ │ ▸ Impact numbers   │ │                                    │ │
│          │ └────────────────────┘ └────────────────────────────────────┘ │
│          │            [Discard]  [Save section]   ● 2 unsaved changes      │
└──────────┴──────────────────────────────────────────────────────────────────┘
```

- Sections are an accordion in page order, and each loads its fields when opened.
- Field components in `js/components/fields/`:
  - **text:** input or textarea with a character counter
  - **richtext:** textarea with Bold, Italic and Line break buttons only
  - **image:** thumbnail, Replace button (upload or pick existing), alt text, size info
- Each section is saved on its own. The frontend sends only the changed keys plus the `etag`.
- `draft.service` tracks unsaved changes and warns before leaving the page or closing the tab.
- The preview iframe loads `SITE_URL + previewUrl` and reloads after each save.
- A 409 conflict shows a dialog: **Reload** (discard my changes) or **Copy my text** first.

### 9.4 Look and feel

The admin reuses the site's look: Lora for headings, DM Sans for body text, Material Icons Outlined and the cream `#fdf8f0` background. All values are defined once in `tokens.css`.

---

## 10. Configuration

`backend/.env.example` lists what to set. `Config.php` validates everything on the first use and stops with a clear message (500, reason in the log) if anything is missing or wrong.

**Required**

| Variable | Notes |
|---|---|
| `DB_NAME`, `DB_USER` | the MySQL database and user (on cPanel both have the `surja8og_` prefix); `DB_PASS`, `DB_HOST` (`localhost`), `DB_PORT` (3306) as needed |
| `JWT_SECRET` | signs the login cookie and keys the OTP hashes (32+ characters) |
| `SIGNUP_ALLOWED_EMAILS` | who may sign up (§6.1) |
| `MAIL_TRANSPORT` | `console` (dev) or `smtp`; with `smtp` also `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` (a display name alone is fine; the address then comes from `SMTP_USER`); `SMTP_SECURE=true` for port 465 |

**Optional (defaults in `Config.php`)**

| Variable | Default |
|---|---|
| `APP_ENV` | `development`; `production` on the server (secure cookie, HSTS, the checks in §7.5) |
| `SITE_ROOT` | `../../frontend`, i.e. this repo's site folder. Relative paths resolve from `admin-panel/backend`. On the server: `/home3/surja8og/miamcharitabletrust.com/frontend`. The backend can't write outside it. |
| `SITE_URL` | empty: the backend serves the public site itself at `/frontend/…` for previews. On the server: `https://miamcharitabletrust.com`. |
| `CORS_ORIGIN` | empty. In development any `localhost` / `127.0.0.1` port is allowed automatically. On the server set it to the admin's own origin (`https://admin.miamcharitabletrust.com`). |
| `SESSION_IDLE_MINUTES` | `30`: logged out after this long without activity (§6.3) |
| `SESSION_MAX_HOURS` | `12`: a new code is needed after this long even when active (§6.3) |
| `BACKUP_KEEP` | `10`: versions of each site file kept in the history |
| `AUDIT_RETENTION_DAYS` | `15`: audit log entries older than this are deleted by the cleanup |
| `OTP_TTL_MINUTES`, `OTP_MAX_ATTEMPTS`, `OTP_RESEND_SECONDS` | `10`, `5`, `60` |
| `OTP_REQUEST_LIMIT`, `OTP_VERIFY_LIMIT` (per IP per 15 min) | `5`, `10` |
| `TRUST_PROXY` | `0`: number of reverse proxies in front of PHP (e.g. `1` behind Cloudflare), for client IPs |
| `LOG_LEVEL` | `info` |

The admin frontend has no settings file to edit: `frontend/js/config/config.js` works out the API and site address from the page's own URL.

---

## 11. Dependencies

| Purpose | What |
|---|---|
| runtime | PHP 8.2+ with `pdo_mysql`, `openssl`, `mbstring`, `json`, `dom` (all present on the host; `/api/v1/health` lists any that are missing) |
| database | MySQL 5.7+ / MariaDB 10.4+ |
| email | PHPMailer 6.9.3, vendored in `backend/lib/` (no Composer) |
| everything else | written in the backend: router, validation, JWT (HS256), rate limiting, HTML parser, logger |
| development only | Node.js + `backend-node/node_modules` to run the Node-vs-PHP checks in `backend/tests/compare/` |

---

## 12. Running and deploying

**Local** (details in `backend/README.md`)

1. XAMPP: start MySQL, create the database `miam_admin`.
2. In `admin-panel/backend`: copy `.env.example` to `.env`, set a random `JWT_SECRET`, run `C:\xampp\php\php.exe bin\migrate.php`.
3. Double-click `start-dev.bat` and open `http://localhost:5000/admin/`. The public site is at `http://localhost:5000/frontend/pages/index/index.html`. With `MAIL_TRANSPORT=console` the code appears in that window.
4. Rehearsal in the production layout with Apache: `xampp-test.md`.

**Production** — `server-setup.md` (decided layout, 2026-10-19, unchanged by the PHP move: same account, separate folders):

```
/home3/surja8og/miamcharitabletrust.com/         ← website (contains frontend/)        https://miamcharitabletrust.com
/home3/surja8og/admin.miamcharitabletrust.com/   ← 2-file stub only                      https://admin.miamcharitabletrust.com
/home3/surja8og/miam-admin/                      ← backend/ frontend/ database/ (private)
```

- PHP runs as the cPanel user, which owns the website folder, so saves need no permission changes.
- With `SITE_URL` set, previews and thumbnails use the real domain (`/auth/me` → `siteUrl`).
- Since the site isn't deployed from git, **the server copy is the only up-to-date version** of the site's content. Keep backups of the website folder (`server-setup.md` §9). The admin's version history covers single edits, not a lost server.
- **Git:** changes made through the admin land in the server's copy of the site. Either commit those regularly or treat the server as the source of truth, so a later upload from git doesn't overwrite them.

---

## 13. Quality checks

There is no unit-test suite (decided on purpose). Instead:

- **Content engine comparison** (`backend/tests/compare/`, see `backend/README.md`): `compare.mjs` runs the Node (parse5) and PHP engines over every registry file and requires the same fields, checksums, patched files and sanitizer output; `fuzz.mjs` does the same for thousands of random malformed fragments. Run both after changing the parser, the sanitizer or the site's component markup.
- **Manual check before each release:** sign up, "User already exists" for the same email, login, a wrong code, logout. Approve a second account in Access Requests. Edit a section, check the site, restore the version.
- **Built-in checks:** bad settings, an unreachable database or pending migrations make the API answer 500 / 503 with the reason in the log; `/api/v1/health` reports database, schema and PHP extensions.

---

## 14. Phased plan

### Phase 0: preparation
- [x] Confirm what the production server can run: no Node.js, PHP 8.3 + MySQL 5.7 (2026-10-24) → PHP backend.
- [ ] Clean up stale leftovers on the site that would confuse the registry: the wrong placeholder IDs in `pages/index/index.html`, the unused `pages/index/index.js`, and duplicate loaders.

### Phase 1: backend foundation (Node, 2026-10; superseded by Phase 3b)
- [x] `package.json`, `server.js` / `app.js`, loaders.
- [x] `config/env.js` with validation; `logger`, `ApiError`, `ApiResponse`, `asyncHandler`.
- [x] Middlewares: requestId, error, notFound, validate, rateLimit, originCheck.
- [x] `/health` with database status.
- [ ] ESLint/Prettier.

### Phase 1b: database (Supabase, Node version; superseded by Phase 3b)
- [x] `database/migrations/0001_init.sql` (admins, otp_codes, audit_log, content_backups, RLS, storage bucket) and `database/README.md` (schema + hand-over guide).
- [x] `pg` pool provider, repositories, migration runner (`db:migrate`, `db:status`), startup check, 503 on database outage, hourly cleanup of expired codes.
- [x] Run `npm run db:migrate` against the Supabase project (personal account, region ap-northeast-2).
- [x] ~~Move the Supabase project to the client's account~~ — no longer needed: the PHP backend uses the hosting account's MySQL.

### Phase 2: authentication (email OTP)
- [x] `admins`, `otpCodes` and `auditLog` repositories, `mail` provider.
- [x] Sign-up and login by emailed code, logout, me, cookie, origin check, rate limits (§6.1).
- [x] Login / sign-up page and a protected app shell with logout in the admin frontend.
- [ ] Configure the production SMTP sender before going live (F1).

### Phase 3: content engine (core)
- [x] `siteFs.provider` (sandbox, atomic write), `lock.provider`, version history in `content_backups` (2026-10-22).
- [x] `htmlContent.provider` (extract + patch), rich-text allow-list, field validation (2026-10-22).
- [ ] `buildRegistry`, `cmsScan` and `cmsVerify` scripts (the registry is maintained by hand; `tests/compare` reads every file).
- [x] Tag components with `data-cms` (all 194 registry files, 1,417 fields).
- [x] `/pages`, `/content` and history/restore endpoints.

### Phase 3b: PHP backend (2026-10-24) ✅
- [x] Skeleton, config, router, errors, logging, `/health` (step 1 of `backend-php-plan.md`).
- [x] MySQL migrations and runner (step 2).
- [x] Email-code auth, sessions, rate limits, audit (step 3); Access Requests and `bin/super-admin.php` (step 4).
- [x] Registry as JSON with path fixes; `/pages` (step 5).
- [x] HTML parser + content engine, proven against the Node engine on all 1,417 fields and 18,000 random fragments (step 6).
- [x] Content save / history / restore, cleanup (step 7); local rehearsal through Apache in the production layout (step 8); docs (step 9).
- [ ] Deploy on cPanel (step 10, `server-setup.md`).

### Phase 4: admin frontend
- [x] Design tokens, base styles, login page, topbar.
- [x] `http.js`, auth guard.
- [x] Sidebar from `/pages/tree`; page view with its sections; content dialog with text / rich text / image fields; history and restore dialog.
- [ ] Router, store.
- [ ] Unsaved-changes guard, preview iframe, conflict dialog, rich-text toolbar instead of raw HTML.
- [ ] Dashboard and history views.

### Phase 5: images
- [ ] Upload pipeline (check type → resize / re-encode with GD) and image browser.
- [ ] Image field with replace, pick existing and alt text.

### Phase 6: roll out to every page
- [x] Tag the pages in the registry (194 files, 1,417 fields).
- [ ] Security pass (§7.5) and backup pruning.
- [ ] Deployment (§12) and a one-page guide for editors.

---

## 15. Risks

| Risk | Mitigation |
|---|---|
| Tagging about 500 component files is the biggest effort. | `cmsScan.js` drafts the tags; review page by page in sidebar order. |
| A developer edits a component and removes a tag by accident. | Run `node tests/compare/compare.mjs` before uploading component changes. |
| The PHP HTML parser reads a construct differently from a browser. | `tests/compare` against parse5 on every file and on random markup; the save re-reads the patched file and refuses (422) if any untouched field changed. |
| Shared hosting limits (PHP version per domain, extensions, mail ports). | `/api/v1/health` reports missing extensions; PHP 8.3 set per subdomain in MultiPHP; SMTP 587 tested open. |
| Some folders and files have spaces or odd characters (`Human…Animal Coexistence.jpeg`, `Child education/`). | The backend URL-encodes paths; new uploads use safe names. |
| A deploy from git overwrites edits made in the admin. | Commit server changes regularly (§12). |
| Browsers cache old HTML fragments. | New image names on upload; recommend short cache headers for `.html`. |

---

## 16. Conventions

- Backend: one class per file, `PascalCase.php` under `src/<Layer>/`, namespace `Miam\<Layer>` (`src/Services/ContentService.php` → `Miam\Services\ContentService`), `declare(strict_types=1)`. Frontend fragments: `kebab-case.html`.
- One concern per file.
- Throw `ApiError` for expected failures; let anything else reach the kernel's error handler. Never catch an exception just to answer 500.
- Never log passwords, tokens or request bodies.
- Commit messages: `feat(admin-backend): …`, `feat(admin-frontend): …`, `chore(site): tag home hero with data-cms`.
- The `example.*` files in each folder are placeholders and get deleted once the first real file lands in that folder.
