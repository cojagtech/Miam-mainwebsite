-- 0001_init.sql — admin panel schema: admins, OTP codes, audit log, content backups.
--
-- Everything lives in its own schema, `miam_admin`, not `public`. Supabase's REST/GraphQL API
-- only exposes schemas listed under Settings → API → "Exposed schemas" (public by default), so
-- these tables are reachable only through the backend's direct database connection.
-- RLS is enabled with no policies as a second lock, in case the schema is ever exposed.
--
-- Run with `npm run db:migrate` from admin-panel/backend. Never edit this file after it has
-- been applied anywhere — add 0002_*.sql instead.

create schema if not exists miam_admin;
revoke all on schema miam_admin from public;
do $$
begin
  if exists (select from pg_roles where rolname = 'anon') then
    execute 'revoke all on schema miam_admin from anon, authenticated';
  end if;
end $$;

-- ── Admin accounts ──────────────────────────────────────────────────────────
create table miam_admin.admins (
  id            uuid        primary key default gen_random_uuid(),
  name          text        not null check (char_length(name) between 2 and 80),
  email         text        not null check (email = lower(email) and char_length(email) <= 254),
  created_at    timestamptz not null default now(),
  last_login_at timestamptz,
  constraint admins_email_key unique (email)
);

comment on table miam_admin.admins is 'People who can log in to the admin panel. Created by the email-OTP sign-up flow.';

-- ── Pending one-time codes ─────────────────────────────────────────────────
-- One row per (purpose, email). Only an HMAC of the code is stored. Rows are deleted when
-- used, when too many wrong attempts are made, and by a cleanup job once expired.
create table miam_admin.otp_codes (
  purpose    text        not null check (purpose in ('signup', 'login')),
  email      text        not null,
  code_hash  bytea       not null,
  meta       jsonb       not null default '{}'::jsonb,
  attempts   smallint    not null default 0,
  sent_at    timestamptz not null default now(),
  expires_at timestamptz not null,
  primary key (purpose, email)
);

create index otp_codes_expires_at_idx on miam_admin.otp_codes (expires_at);

comment on table miam_admin.otp_codes is 'Pending email login/sign-up codes (hashed). Short-lived.';
comment on column miam_admin.otp_codes.meta is 'Data carried from the request step to the verify step, e.g. {"name": "…"} at sign-up.';

-- ── Audit log ───────────────────────────────────────────────────────────────
create table miam_admin.audit_log (
  id          bigint      generated always as identity primary key,
  created_at  timestamptz not null default now(),
  admin_id    uuid        references miam_admin.admins (id) on delete set null,
  admin_email text,
  action      text        not null,
  ip          text,
  request_id  text,
  details     jsonb       not null default '{}'::jsonb
);

create index audit_log_created_at_idx on miam_admin.audit_log (created_at desc);
create index audit_log_admin_id_idx on miam_admin.audit_log (admin_id);

comment on table miam_admin.audit_log is 'Append-only record of who did what: auth.signup, auth.login, auth.logout, content.update, …';
comment on column miam_admin.audit_log.admin_email is 'Copied at write time so the entry stays readable if the admin is deleted.';

-- ── Content backups ─────────────────────────────────────────────────────────
-- Metadata for each before-edit copy of a site file. The file itself is stored in the
-- private Storage bucket `content-backups` under `storage_path`.
create table miam_admin.content_backups (
  id            uuid        primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  admin_id      uuid        references miam_admin.admins (id) on delete set null,
  admin_email   text,
  file_path     text        not null,
  storage_path  text        not null unique,
  page_id       text,
  section_id    text,
  changed_keys  text[]      not null default '{}',
  sha256_before text        not null,
  sha256_after  text,
  size_bytes    integer     check (size_bytes >= 0)
);

create index content_backups_file_path_idx on miam_admin.content_backups (file_path, created_at desc);
create index content_backups_page_idx on miam_admin.content_backups (page_id, created_at desc);

comment on table miam_admin.content_backups is 'Version history of edited site files; one row per save, content in Storage.';
comment on column miam_admin.content_backups.file_path is 'Path relative to SITE_ROOT, e.g. component/index/hero/hero.html';

-- ── Row level security (no policies = no access through Supabase APIs) ─────
alter table miam_admin.admins          enable row level security;
alter table miam_admin.otp_codes       enable row level security;
alter table miam_admin.audit_log       enable row level security;
alter table miam_admin.content_backups enable row level security;

-- ── Storage bucket for backup files (Supabase only) ────────────────────────
do $$
begin
  if exists (select from information_schema.tables where table_schema = 'storage' and table_name = 'buckets') then
    insert into storage.buckets (id, name, public, file_size_limit)
    values ('content-backups', 'content-backups', false, 10485760)
    on conflict (id) do nothing;
  end if;
end $$;
