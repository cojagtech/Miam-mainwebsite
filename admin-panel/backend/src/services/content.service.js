// admin-panel/backend/src/services/content.service.js
import { findSection } from "../registry/pages.registry.js";
import { siteFs } from "../providers/siteFs.provider.js";
import { htmlContent } from "../providers/htmlContent.provider.js";
import { backupProvider } from "../providers/backup.provider.js";
import { fileLock } from "../providers/lock.provider.js";
import { computeFileHash } from "../utils/hash.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { ApiError } from "../utils/ApiError.js";
import { logger } from "../utils/logger.js";

export const contentService = {
  /**
   * Retrieves parsed [data-cms] editable fields and state for a page section.
   */
  async getSectionContent(pageId, sectionId) {
    const target = findSection(pageId, sectionId);
    if (!target) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, `Section '${sectionId}' not found on page '${pageId}'`);
    }

    const { page, section } = target;
    const html = await siteFs.readComponentHtml(section.file);
    const { fields, etag, hasEditableFields } = htmlContent.extractFields(html);
    const canUndo = await backupProvider.hasPreviousVersion(pageId, sectionId);

    return {
      pageId,
      pageLabel: page.label,
      sectionId,
      sectionLabel: section.label,
      file: section.file,
      fields,
      etag,
      hasEditableFields,
      canUndo,
    };
  },

  /**
   * Saves updated field values into the component HTML file.
   * Performs optimistic locking, single-slot backup, and byte-accurate in-place patching.
   */
  async saveSectionContent(pageId, sectionId, updates, ifMatch = null, adminUser = null) {
    const target = findSection(pageId, sectionId);
    if (!target) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, `Section '${sectionId}' not found on page '${pageId}'`);
    }

    const { page, section } = target;

    return await fileLock.withLock(section.file, async () => {
      // 1. Read current content
      const currentHtml = await siteFs.readComponentHtml(section.file);
      const currentEtag = computeFileHash(currentHtml);

      // 2. Optimistic concurrency control (if caller provided ifMatch)
      if (ifMatch && ifMatch !== currentEtag) {
        throw new ApiError(
          HTTP_STATUS.CONFLICT,
          "Content was modified concurrently by another admin. Please refresh and try again."
        );
      }

      // 3. Save single-slot previous version before overwriting
      await backupProvider.savePreviousVersion(
        pageId,
        sectionId,
        section.file,
        currentHtml,
        adminUser?.email || "admin",
        Object.keys(updates)
      );

      // 4. In-place reverse byte-patching
      const patchedHtml = htmlContent.patchFields(currentHtml, updates);

      // 5. Atomic write to disk
      await siteFs.writeComponentHtmlAtomic(section.file, patchedHtml);

      logger.info(
        { pageId, sectionId, file: section.file, admin: adminUser?.email },
        "Section content updated successfully"
      );

      // 6. Return fresh state
      const { fields, etag, hasEditableFields } = htmlContent.extractFields(patchedHtml);

      return {
        pageId,
        pageLabel: page.label,
        sectionId,
        sectionLabel: section.label,
        file: section.file,
        fields,
        etag,
        hasEditableFields,
        canUndo: true,
      };
    });
  },

  /**
   * Undoes the last change for a page section by restoring the single-slot previous version.
   */
  async undoSectionContent(pageId, sectionId, adminUser = null) {
    const target = findSection(pageId, sectionId);
    if (!target) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, `Section '${sectionId}' not found on page '${pageId}'`);
    }

    const { page, section } = target;

    return await fileLock.withLock(section.file, async () => {
      // 1. Fetch previous backup HTML
      const previousHtml = await backupProvider.getPreviousVersion(pageId, sectionId);
      if (!previousHtml) {
        throw new ApiError(HTTP_STATUS.BAD_REQUEST, "No previous version available to undo for this section");
      }

      // 2. Atomically write previous version back to component file
      await siteFs.writeComponentHtmlAtomic(section.file, previousHtml);

      // 3. Clear backup since single-step undo has been consumed
      await backupProvider.clearPreviousVersion(pageId, sectionId);

      logger.info(
        { pageId, sectionId, file: section.file, admin: adminUser?.email },
        "Section content restored from previous version"
      );

      // 4. Return restored state
      const { fields, etag, hasEditableFields } = htmlContent.extractFields(previousHtml);

      return {
        pageId,
        pageLabel: page.label,
        sectionId,
        sectionLabel: section.label,
        file: section.file,
        fields,
        etag,
        hasEditableFields,
        canUndo: false,
      };
    });
  },
};
