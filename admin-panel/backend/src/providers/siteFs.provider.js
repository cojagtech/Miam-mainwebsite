// admin-panel/backend/src/providers/siteFs.provider.js
import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";
import { config } from "../config/env.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { ApiError } from "../utils/ApiError.js";

const SITE_ROOT = path.resolve(config.paths.siteRoot);

export const siteFs = {
  /**
   * Resolves a path relative to SITE_ROOT and prevents path traversal outside SITE_ROOT.
   * @param {string} relativePath - path relative to frontend/ e.g. "component/index/hero/hero.html"
   * @returns {string} Absolute normalized filesystem path
   */
  safeResolve(relativePath) {
    if (!relativePath || typeof relativePath !== "string") {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, "File path is required");
    }

    // Strip leading slashes and normalize separators
    const cleanRel = relativePath.replace(/^[/\\]+/, "").replace(/\\/g, "/");
    const resolved = path.resolve(SITE_ROOT, cleanRel);

    // Verify it is strictly inside SITE_ROOT
    if (!resolved.startsWith(SITE_ROOT + path.sep) && resolved !== SITE_ROOT) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Forbidden path: access outside site root is denied`);
    }

    return resolved;
  },

  /**
   * Checks whether a component file exists.
   * @param {string} relativePath
   * @returns {Promise<boolean>}
   */
  async fileExists(relativePath) {
    try {
      const fullPath = this.safeResolve(relativePath);
      await fs.access(fullPath);
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Reads the raw UTF-8 content of a component file.
   * @param {string} relativePath
   * @returns {Promise<string>}
   */
  async readComponentHtml(relativePath) {
    const fullPath = this.safeResolve(relativePath);
    try {
      return await fs.readFile(fullPath, "utf-8");
    } catch (err) {
      if (err.code === "ENOENT") {
        throw new ApiError(HTTP_STATUS.NOT_FOUND, `Component file not found: ${relativePath}`);
      }
      throw err;
    }
  },

  /**
   * Writes content atomically: writes to a .tmp file first, flushes, then renames.
   * @param {string} relativePath
   * @param {string} newContent
   * @returns {Promise<void>}
   */
  async writeComponentHtmlAtomic(relativePath, newContent) {
    const fullPath = this.safeResolve(relativePath);
    const dir = path.dirname(fullPath);
    const tmpPath = `${fullPath}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;

    // Ensure directory exists
    await fs.mkdir(dir, { recursive: true });

    // Write to temp file
    await fs.writeFile(tmpPath, newContent, "utf-8");

    // Atomically replace target file
    try {
      await fs.rename(tmpPath, fullPath);
    } catch (err) {
      // Clean up tmp on failure
      await fs.unlink(tmpPath).catch(() => {});
      throw err;
    }
  },
};
