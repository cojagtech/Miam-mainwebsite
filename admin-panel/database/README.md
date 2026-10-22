# Mïam Admin — Database

The admin panel stores its own data in **Supabase (Postgres)**: admin accounts, pending login codes, the audit log, and the version history of edited site files. The website's content itself stays in the site's HTML files.

Everything that defines the database lives in this folder, so it can be rebuilt in any Supabase project (or any Postgres 15+ database) from scratch.

```
database/
├── README.md              ← this file
└── migrations/
    ├── 0001_init.sql      ← schema, tables, indexes, RLS, storage bucket
    ├── 0002_roles.sql     ← role column (super_admin / admin / unauthorized), single super admin
    └── 0003_content_history.sql ← version history stored in the table (file content per save)
```

The backend connects with a normal Postgres connection string (`DATABASE_URL` in `admin-panel/backend/.env`). It does **not** use Supabase's REST API or Supabase Auth, so nothing depends on a particular Supabase account.

---

## 1. Schema

All tables are in the **`miam_admin`** schema, not `public`. Supabase's auto-generated REST/GraphQL API only serves the schemas listed in *Project Settings → API → Exposed schemas* (just `public` by default), so these tables can't be reached through the project's public API keys. Row Level Security is also enabled on every table with **no policies**, as a second lock. The backend connects as the database owner and isn't affected by either.

| Table | Purpose | Key columns |
|---|---|---|
| `admins` | Everyone who signed up | `id` uuid PK, `name`, `email` (unique, lowercase), `role` (`super_admin` (max one) / `admin` / `unauthorized`, default `unauthorized`), `role_updated_at`, `role_updated_by` → admins, `created_at`, `last_login_at` |
| `otp_codes` | Pending email codes, hashed (HMAC-SHA256) | PK (`purpose`, `email`), `code_hash`, `meta` jsonb, `attempts`, `sent_at`, `expires_at` |
| `audit_log` | Who did what, append-only; entries older than 15 days are deleted by the backend's hourly cleanup (`AUDIT_RETENTION_DAYS`) | `id`, `created_at`, `admin_id` → admins, `admin_email`, `action`, `ip`, `request_id`, `details` jsonb |
| `content_backups` | Version history: one row per save or restore of a site file, holding the **whole file as it was before**; only the newest 2 per file are kept (`BACKUP_KEEP`) | `id`, `file_path`, `content`, `action` (`update`/`restore`), `restored_from`, `page_id`, `section_id`, `changed_keys`, `sha256_before/after`, `admin_id`, `admin_email` |
| `schema_migrations` | Which migration files have been applied | `version`, `checksum`, `applied_at` |

**Storage:** not used. Migration `0001` created a `content-backups` bucket, but since `0003` the history lives in the `content_backups` table. Supabase doesn't allow deleting the bucket from SQL, so it stays empty; you can delete it in the dashboard (Storage).

```
admins 1 ──── * audit_log        (admin_id, set null if the admin is deleted)
admins 1 ──── * content_backups  (admin_id, set null if the admin is deleted)
otp_codes                        (standalone, keyed by purpose + email)
```

---

## 2. Setting up a database (new or empty project)

1. **Get the connection string.** Supabase dashboard → your project → **Connect** → **Session pooler** → copy the URI. Use the Session pooler: the "Direct connection" is IPv6-only on most plans and the "Transaction pooler" doesn't suit a long-running server.
2. Put it in `admin-panel/backend/.env` as `DATABASE_URL`, with `[YOUR-PASSWORD]` replaced by the database password. Special characters in the password must be URL-encoded (`@` → `%40`, `#` → `%23`, `/` → `%2F`).
3. From `admin-panel/backend`:

   ```bash
   npm install
   npm run db:migrate     # creates the miam_admin schema, tables and storage bucket
   npm run db:status      # every migration should say "applied"
   ```

   After the first person signs up, make them the super admin:

   ```bash
   npm run user:super-admin -- their@email.com
   ```

4. `npm run dev`. The server checks the connection and refuses to start if a migration is pending.

The database password is only in `.env`, which git ignores. Never commit it or paste it into chat or tickets.

---

## 3. Changing the schema

- **Never edit a migration that has already been applied** (anywhere: your project, the client's, a teammate's). The runner stores a checksum of each file and refuses to run if an applied file has changed.
- Add a new file instead: `0002_short_description.sql`, `0003_…`. Keep the 4-digit number prefix and the order. Each file runs inside a transaction, so a failing file leaves nothing half-applied.
- Write the schema name in every statement (`miam_admin.admins`), and enable RLS on any new table:

  ```sql
  alter table miam_admin.<new_table> enable row level security;
  ```

- Commit the new file, then run `npm run db:migrate` against every database that should get the change.

---

## 4. Moving the database to the client's Supabase account

The project currently lives on a personal Supabase account. There are two ways to move it to the client's account.

### Option A: transfer the whole project (recommended)

Supabase can move a project to another organization, keeping the database, storage files and settings. See [Supabase docs: project transfer](https://supabase.com/docs/guides/platform/project-transfer).

1. The client signs up at supabase.com with their email and creates an **organization**.
2. The client invites the personal account into that organization (Organization → Team → Invite). Being a **member** of the target organization is enough.
3. Logged in with the personal account, which must be an **owner** of the current organization: open the project → **Project Settings → General → Transfer project** → choose the client's organization → confirm.
4. Check that nothing blocks the transfer:
   - no GitHub integration connected
   - no log drains
   - the client's organization doesn't already have its maximum number of free projects (Free plan allows 2)
5. After the transfer, the client removes the personal account from their organization and **resets the database password** (Project Settings → Database). Then update `DATABASE_URL` on the server with the new password. Copy the connection string again from **Connect** to confirm the host is unchanged.

Moving from a paid plan to a Free plan can cause 1–2 minutes of downtime. Otherwise there is usually none.

### Option B: new project and copy the data

Use this if a transfer isn't possible (e.g. the client wants a different region; transfers can't change region).

1. The client creates a new project. You get its **Session pooler** connection string, called `NEW_URL` below. Call the current one `OLD_URL`.
2. Create the schema in the new project. Point `DATABASE_URL` at `NEW_URL` temporarily and run:

   ```bash
   npm run db:migrate
   ```

3. Stop the admin backend so no new data is written. Then copy the data (needs the Postgres client tools `pg_dump` / `psql`, version 15+):

   ```bash
   pg_dump "OLD_URL" --data-only --schema=miam_admin \
     --exclude-table=miam_admin.schema_migrations --exclude-table=miam_admin.otp_codes \
     --no-owner --no-privileges -f miam_admin_data.sql

   psql "NEW_URL" -v ON_ERROR_STOP=1 -c "set session_replication_role = replica;" -f miam_admin_data.sql
   ```

   `otp_codes` holds only short-lived codes and doesn't need copying. `schema_migrations` is already filled by step 2.

   Without the Postgres tools installed, the Supabase CLI works too: `npx supabase db dump --db-url "OLD_URL" --data-only --schema miam_admin -f miam_admin_data.sql`.

4. Nothing else to copy: the version history is in `content_backups` and comes with the data dump.
5. Set `DATABASE_URL` on the server to `NEW_URL` and start the backend. Check `npm run db:status` and log in. Roles are copied with the data, so the super admin stays the same.
6. Once everything works, delete `miam_admin_data.sql` (it contains admin emails) and, when the client is happy, pause or delete the old project.

### Either way

- `JWT_SECRET` in `.env` is not stored in the database. Keep the same value and existing logins stay valid. Change it and everyone simply logs in again.
- The handover checklist for the client:
  - Supabase organization owned by the client's email
  - database password reset
  - `DATABASE_URL` updated on the server
  - the personal account removed from the organization
