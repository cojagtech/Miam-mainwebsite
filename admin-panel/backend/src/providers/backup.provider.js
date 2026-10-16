// admin-panel/backend/src/providers/backup.provider.js
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { db } from "./database.provider.js";
import { logger } from "../utils/logger.js";
import { computeFileHash } from "../utils/hash.js";

const BACKEND_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const BACKUP_DIR = path.resolve(BACKEND_ROOT, "../backups/content");

export const backupProvider = {
  /**
   * Returns the filename for a section's single-slot backup.
   */
  getBackupPath(pageId, sectionId) {
    const safePage = String(pageId).replace(/[^a-zA-Z0-9_-]/g, "_");
    const safeSection = String(sectionId).replace(/[^a-zA-Z0-9_-]/g, "_");
    return path.join(BACKUP_DIR, `${safePage}__${safeSection}.previous.html`);
  },

  /**
   * Saves the current HTML as the single previous-version backup.
   * Overwrites any prior backup for this page and section.
   * @param {string} pageId
   * @param {string} sectionId
   * @param {string} filePath - relative file path e.g. "component/index/hero/hero.html"
   * @param {string} originalHtml - the HTML content right before edits are applied
   * @param {string} adminEmail - who made the edit
   * @param {string[]} changedKeys - keys modified
   */
  async savePreviousVersion(pageId, sectionId, filePath, originalHtml, adminEmail = null, changedKeys = []) {
    // 1. Write to local disk single-slot backup
    try {
      await fs.mkdir(BACKUP_DIR, { recursive: true });
      const backupPath = this.getBackupPath(pageId, sectionId);
      await fs.writeFile(backupPath, originalHtml, "utf-8");
    } catch (err) {
      logger.warn({ err, pageId, sectionId }, "Could not write local single-slot backup file");
    }

    // 2. Upsert in database table miam_admin.content_backups
    try {
      const shaBefore = computeFileHash(originalHtml);
      const storageKey = `backup://${pageId}/${sectionId}/previous.html`;

      const sql = `
        insert into miam_admin.content_backups
          (page_id, section_id, file_path, storage_path, admin_email, changed_keys, sha256_before, size_bytes, created_at)
        values
          ($1, $2, $3, $4, $5, $6, $7, $8, now())
        on conflict (storage_path)
        do update set
          admin_email = excluded.admin_email,
          changed_keys = excluded.changed_keys,
          sha256_before = excluded.sha256_before,
          size_bytes = excluded.size_bytes,
          created_at = now()
      `;

      await db.query(sql, [
        pageId,
        sectionId,
        filePath,
        storageKey,
        adminEmail,
        changedKeys,
        shaBefore,
        Buffer.byteLength(originalHtml, "utf-8"),
      ]);
    } catch (err) {
      // Database is optional/resilient: log warning if DB unavailable
      logger.warn({ err: err.message, pageId, sectionId }, "Could not record backup in database");
    }
  },

  /**
   * Checks whether a previous backup exists for this section.
   * @param {string} pageId
   * @param {string} sectionId
   * @returns {Promise<boolean>}
   */
  async hasPreviousVersion(pageId, sectionId) {
    try {
      const backupPath = this.getBackupPath(pageId, sectionId);
      await fs.access(backupPath);
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Retrieves the previous HTML content for undo.
   * @param {string} pageId
   * @param {string} sectionId
   * @returns {Promise<string|null>}
   */
  async getPreviousVersion(pageId, sectionId) {
    try {
      const backupPath = this.getBackupPath(pageId, sectionId);
      return await fs.readFile(backupPath, "utf-8");
    } catch {
      return null;
    }
  },

  /**
   * Cleans up the single-slot backup after an undo has been performed.
   * @param {string} pageId
   * @param {string} sectionId
   */
  async clearPreviousVersion(pageId, sectionId) {
    try {
      const backupPath = this.getBackupPath(pageId, sectionId);
      await fs.unlink(backupPath).catch(() => {});
    } catch {
      // ignore
    }

    try {
      const storageKey = `backup://${pageId}/${sectionId}/previous.html`;
      await db.query(`delete from miam_admin.content_backups where storage_path = $1`, [storageKey]);
    } catch {
      // ignore
    }
  },
};
