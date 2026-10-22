// Reading, saving and restoring the [data-cms] content of site sections.
//
// Save:    lock file → checksum must match what the editor loaded (else 409) → validate values
//          against the file's real fields → keep only changed values → patch → check the
//          structure survived → store the old version in history (abort if that fails)
//          → write atomically → audit.
// Restore: same lock + checksum check; the current version goes into history first, so a
//          restore can itself be undone.
//
// `ctx` is { ip, requestId } for the audit log.

import { config } from "../config/env.js";
import { AUDIT_ACTION } from "../constants/auth.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { MESSAGES } from "../constants/messages.js";
import { fileLock } from "../providers/lock.provider.js";
import { htmlContent } from "../providers/htmlContent.provider.js";
import { siteFs } from "../providers/siteFs.provider.js";
import { findSection } from "../registry/pages.registry.js";
import { auditLogRepository } from "../repositories/auditLog.repository.js";
import { contentBackupsRepository } from "../repositories/contentBackups.repository.js";
import { ApiError } from "../utils/ApiError.js";
import { computeFileHash } from "../utils/hash.js";
import { logger } from "../utils/logger.js";
import { validateFieldUpdates } from "../validators/contentFields.validator.js";

function resolve(pageId, sectionId) {
  const target = findSection(pageId, sectionId);
  if (!target) throw new ApiError(HTTP_STATUS.NOT_FOUND, MESSAGES.SECTION_NOT_FOUND);
  return target;
}

function assertNotChanged(currentEtag, ifMatch) {
  if (ifMatch !== currentEtag) throw new ApiError(HTTP_STATUS.CONFLICT, MESSAGES.CONTENT_CONFLICT);
}

async function sectionState(pageId, sectionId, { page, section }, html) {
  const { fields, etag, hasEditableFields } = htmlContent.extractFields(html);
  return {
    pageId,
    pageLabel: page.label,
    sectionId,
    sectionLabel: section.label,
    file: section.file,
    fields,
    etag,
    hasEditableFields,
    historyCount: await contentBackupsRepository.countByFile(section.file),
  };
}

async function storeVersion(entry) {
  try {
    return await contentBackupsRepository.create(entry);
  } catch (err) {
    logger.error({ err, file: entry.filePath }, "Could not store content backup");
    throw new ApiError(HTTP_STATUS.SERVICE_UNAVAILABLE, MESSAGES.BACKUP_FAILED);
  }
}

// History pruning and audit are best effort: the file is already saved.
async function afterWrite(filePath, audit) {
  await contentBackupsRepository
    .prune(filePath, config.backupKeep)
    .catch((err) => logger.warn({ err, filePath }, "Could not prune content history"));
  await auditLogRepository.create(audit).catch((err) => logger.error({ err }, "Could not write audit log"));
}

export const contentService = {
  async getSection(pageId, sectionId) {
    const target = resolve(pageId, sectionId);
    const html = await siteFs.readComponentHtml(target.section.file);
    return sectionState(pageId, sectionId, target, html);
  },

  async saveSection(pageId, sectionId, updates, ifMatch, admin, ctx) {
    const target = resolve(pageId, sectionId);
    const { file } = target.section;

    return fileLock.withLock(file, async () => {
      const html = await siteFs.readComponentHtml(file);
      const before = htmlContent.extractFields(html);
      assertNotChanged(before.etag, ifMatch);

      const errors = validateFieldUpdates(before.fields, updates);
      if (errors.length) throw new ApiError(HTTP_STATUS.UNPROCESSABLE_ENTITY, MESSAGES.VALIDATION_FAILED, errors);

      const fieldsByKey = new Map(before.fields.map((f) => [f.key, f]));
      const changed = Object.fromEntries(
        Object.entries(updates).filter(([key, value]) => !htmlContent.isUnchanged(fieldsByKey.get(key), value)),
      );
      const changedKeys = Object.keys(changed);
      if (!changedKeys.length) {
        return { ...(await sectionState(pageId, sectionId, target, html)), saved: false };
      }

      const patched = htmlContent.patchFields(html, changed);

      // Every field must still be there, and the untouched ones must be untouched.
      const after = htmlContent.extractFields(patched);
      const afterByKey = new Map(after.fields.map((f) => [f.key, f]));
      const structureOk =
        after.fields.length === before.fields.length &&
        before.fields.every(
          (f) => afterByKey.has(f.key) && (changedKeys.includes(f.key) || JSON.stringify(afterByKey.get(f.key).value) === JSON.stringify(f.value)),
        );
      if (!structureOk) {
        logger.error({ file, changedKeys }, "Patch would change section structure; save aborted");
        throw new ApiError(HTTP_STATUS.UNPROCESSABLE_ENTITY, MESSAGES.CONTENT_STRUCTURE_CHANGED);
      }

      await storeVersion({
        filePath: file,
        pageId,
        sectionId,
        content: html,
        shaBefore: before.etag,
        shaAfter: after.etag,
        changedKeys,
        admin,
      });
      await siteFs.writeComponentHtmlAtomic(file, patched);

      await afterWrite(file, {
        action: AUDIT_ACTION.CONTENT_UPDATE,
        admin,
        ...ctx,
        details: { pageId, sectionId, file, keys: changedKeys },
      });

      return { ...(await sectionState(pageId, sectionId, target, patched)), saved: true, changedKeys };
    });
  },

  async listHistory(pageId, sectionId) {
    const { section } = resolve(pageId, sectionId);
    return { file: section.file, versions: await contentBackupsRepository.listByFile(section.file) };
  },

  async restoreVersion(pageId, sectionId, backupId, ifMatch, admin, ctx) {
    const target = resolve(pageId, sectionId);
    const { file } = target.section;

    return fileLock.withLock(file, async () => {
      const html = await siteFs.readComponentHtml(file);
      const currentEtag = computeFileHash(html);
      assertNotChanged(currentEtag, ifMatch);

      const version = await contentBackupsRepository.findWithContent(backupId);
      if (!version || version.filePath !== file) throw new ApiError(HTTP_STATUS.NOT_FOUND, MESSAGES.VERSION_NOT_FOUND);

      await storeVersion({
        filePath: file,
        pageId,
        sectionId,
        content: html,
        shaBefore: currentEtag,
        shaAfter: computeFileHash(version.content),
        admin,
        action: "restore",
        restoredFrom: version.id,
      });
      await siteFs.writeComponentHtmlAtomic(file, version.content);

      await afterWrite(file, {
        action: AUDIT_ACTION.CONTENT_RESTORE,
        admin,
        ...ctx,
        details: { pageId, sectionId, file, versionId: version.id, versionDate: version.createdAt },
      });

      return sectionState(pageId, sectionId, target, version.content);
    });
  },
};
