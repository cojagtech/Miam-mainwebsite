-- 0001_init.sql — admin panel schema for MySQL 5.7+ / MariaDB 10.4+ (PHP backend).
--
-- The final shape of the Postgres migrations 0001–0003 (backend-node), in one file:
-- accounts with roles, pending login codes, audit log, version history of site files, plus
-- rate-limit counters (the Node version kept those in memory).
--
-- Tables are prefixed miam_ because a cPanel database has no separate schemas.
-- MySQL commits each CREATE TABLE immediately (no transactional DDL), so every statement is
-- written to be safe to re-run: if a run fails half-way, fix the cause and run it again.
--
-- Run with `php bin/migrate.php` from admin-panel/backend. Never edit this file after it has
-- been applied anywhere — add 0002_*.sql instead.

-- ── Admin accounts ──────────────────────────────────────────────────────────
-- role: super_admin (exactly one; approves everyone else), admin (can edit content),
--       unauthorized (signed up, waiting for approval; can't log in).
-- At most one super admin: super_admin_flag is 1 only for the super admin and NULL for
-- everyone else, and a unique index allows many NULLs but only one 1.
CREATE TABLE IF NOT EXISTS miam_admins (
  id               CHAR(36)     CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  name             VARCHAR(80)  NOT NULL,
  email            VARCHAR(254) NOT NULL COMMENT 'lower-case, set by the validator',
  role             ENUM('super_admin', 'admin', 'unauthorized') NOT NULL DEFAULT 'unauthorized',
  super_admin_flag TINYINT      GENERATED ALWAYS AS (IF(role = 'super_admin', 1, NULL)) STORED,
  created_at       DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  last_login_at    DATETIME(3)  NULL,
  role_updated_at  DATETIME(3)  NULL,
  role_updated_by  CHAR(36)     CHARACTER SET ascii COLLATE ascii_bin NULL COMMENT 'the super admin who last changed the role',
  PRIMARY KEY (id),
  UNIQUE KEY admins_email_key (email),
  UNIQUE KEY admins_single_super_admin (super_admin_flag),
  KEY admins_role_idx (role, created_at),
  CONSTRAINT admins_role_updated_by_fk FOREIGN KEY (role_updated_by) REFERENCES miam_admins (id) ON DELETE SET NULL
) ENGINE=InnoDB ROW_FORMAT=DYNAMIC DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='People who can log in to the admin panel. Created by the email-code sign-up flow.';

-- ── Pending one-time codes ─────────────────────────────────────────────────
-- One row per (purpose, email). Only an HMAC of the code is stored. Rows are deleted when
-- used, after too many wrong attempts, and by the cleanup job once expired.
CREATE TABLE IF NOT EXISTS miam_otp_codes (
  purpose    ENUM('signup', 'login') NOT NULL,
  email      VARCHAR(254)      NOT NULL,
  code_hash  BINARY(32)        NOT NULL,
  meta       TEXT              NOT NULL COMMENT 'JSON carried from request to verify, e.g. {"name": "…"} at sign-up',
  attempts   SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  sent_at    DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  expires_at DATETIME(3)       NOT NULL,
  PRIMARY KEY (purpose, email),
  KEY otp_codes_expires_at_idx (expires_at)
) ENGINE=InnoDB ROW_FORMAT=DYNAMIC DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Pending email login/sign-up codes (hashed). Short-lived.';

-- ── Audit log ───────────────────────────────────────────────────────────────
-- Who did what: auth.signup, auth.login, auth.logout, access.role_change, content.update,
-- content.restore. Entries older than AUDIT_RETENTION_DAYS are deleted by the cleanup job.
CREATE TABLE IF NOT EXISTS miam_audit_log (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  created_at  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  admin_id    CHAR(36)     CHARACTER SET ascii COLLATE ascii_bin NULL,
  admin_email VARCHAR(254) NULL COMMENT 'copied at write time so the entry stays readable if the admin is deleted',
  action      VARCHAR(64)  NOT NULL,
  ip          VARCHAR(64)  NULL,
  request_id  VARCHAR(64)  NULL,
  details     TEXT         NOT NULL COMMENT 'JSON',
  PRIMARY KEY (id),
  KEY audit_log_created_at_idx (created_at),
  KEY audit_log_admin_id_idx (admin_id),
  CONSTRAINT audit_log_admin_fk FOREIGN KEY (admin_id) REFERENCES miam_admins (id) ON DELETE SET NULL
) ENGINE=InnoDB ROW_FORMAT=DYNAMIC DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Append-only record of who did what.';

-- ── Version history of edited site files ───────────────────────────────────
-- One row per save or restore, holding the whole file as it was before the change (what
-- "Restore" writes back). Only the newest BACKUP_KEEP rows per file are kept.
CREATE TABLE IF NOT EXISTS miam_content_backups (
  id            CHAR(36)     CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  created_at    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  admin_id      CHAR(36)     CHARACTER SET ascii COLLATE ascii_bin NULL,
  admin_email   VARCHAR(254) NULL,
  file_path     VARCHAR(512) NOT NULL COMMENT 'relative to SITE_ROOT, e.g. component/index/hero/hero.html',
  page_id       VARCHAR(100) NULL,
  section_id    VARCHAR(100) NULL,
  changed_keys  TEXT         NOT NULL COMMENT 'JSON array of field keys',
  sha256_before CHAR(64)     CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  sha256_after  CHAR(64)     CHARACTER SET ascii COLLATE ascii_bin NULL,
  size_bytes    INT UNSIGNED NULL,
  content       MEDIUMTEXT   NOT NULL COMMENT 'full file content before the change',
  action        ENUM('update', 'restore') NOT NULL DEFAULT 'update',
  restored_from CHAR(36)     CHARACTER SET ascii COLLATE ascii_bin NULL,
  PRIMARY KEY (id),
  KEY content_backups_file_idx (file_path, created_at),
  KEY content_backups_page_idx (page_id, created_at),
  CONSTRAINT content_backups_admin_fk FOREIGN KEY (admin_id) REFERENCES miam_admins (id) ON DELETE SET NULL,
  CONSTRAINT content_backups_restored_from_fk FOREIGN KEY (restored_from) REFERENCES miam_content_backups (id) ON DELETE SET NULL
) ENGINE=InnoDB ROW_FORMAT=DYNAMIC DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Version history of edited site files.';

-- ── Rate-limit counters ────────────────────────────────────────────────────
-- Fixed windows per key (e.g. "otpRequest:203.0.113.7"), like express-rate-limit.
-- Expired rows are removed by the cleanup job.
CREATE TABLE IF NOT EXISTS miam_rate_limits (
  rl_key   VARCHAR(191) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  hits     INT UNSIGNED NOT NULL,
  reset_at DATETIME(3)  NOT NULL,
  PRIMARY KEY (rl_key),
  KEY rate_limits_reset_at_idx (reset_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Per-IP request counters for the API and the login-code limits.';
