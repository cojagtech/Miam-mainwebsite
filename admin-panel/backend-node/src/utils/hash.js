// admin-panel/backend/src/utils/hash.js
import crypto from "node:crypto";

/**
 * Computes a fast sha256 hash of a string, used as an ETag / integrity checksum.
 * @param {string|Buffer} content
 * @returns {string} 64-character hex string
 */
export function computeFileHash(content) {
  return crypto.createHash("sha256").update(content || "").digest("hex");
}
