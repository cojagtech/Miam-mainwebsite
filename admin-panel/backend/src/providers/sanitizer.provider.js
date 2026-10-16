// admin-panel/backend/src/providers/sanitizer.provider.js
import { ALLOWED_RICHTEXT_TAGS } from "../constants/fieldTypes.js";

/**
 * Sanitizes rich-text HTML:
 * - Keeps only allowed tags: <b>, <i>, <strong>, <em>, <br>, <span>, <u>
 * - Strips all attributes from tags (preventing onclick, onerror, style injections)
 * - Escapes or removes any other tag (e.g. <script>, <iframe>, <object>)
 * @param {string} input
 * @returns {string} Sanitized HTML string
 */
export function sanitizeHtmlContent(input) {
  if (!input || typeof input !== "string") return "";

  // Remove script and style blocks entirely
  let clean = input.replace(/<\s*(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "");

  // Replace disallowed tags with escaped text, but preserve allowed tags
  const tagRegex = /<\/?([a-zA-Z0-9]+)(?:\s+[^>]*)?\/?>/g;

  clean = clean.replace(tagRegex, (match, tagName) => {
    const lower = tagName.toLowerCase();
    const isClosing = match.startsWith("</");
    const isSelfClosing = match.endsWith("/>") || lower === "br";

    if (ALLOWED_RICHTEXT_TAGS.includes(lower)) {
      if (lower === "br") return "<br />";
      if (isClosing) return `</${lower}>`;
      return `<${lower}>`;
    }

    // Strip disallowed tags
    return "";
  });

  return clean;
}

/**
 * Sanitizes plain text input: escapes HTML special characters.
 * @param {string} input
 * @returns {string}
 */
export function escapePlainText(input) {
  if (typeof input !== "string") return "";
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
