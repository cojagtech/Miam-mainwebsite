// admin-panel/backend/src/providers/htmlContent.provider.js
import * as parse5 from "parse5";
import { FIELD_TYPES } from "../constants/fieldTypes.js";
import { computeFileHash } from "../utils/hash.js";
import { sanitizeHtmlContent, escapePlainText } from "./sanitizer.provider.js";

/**
 * Converts a camelCase or kebab-case key into a human-friendly label.
 * e.g. "heroTitle" -> "Hero Title", "card-1-text" -> "Card 1 Text"
 */
function keyToLabel(key) {
  if (!key) return "";
  return key
    .replace(/[-_]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

/**
 * Extracts a background-image URL from an inline style string.
 */
function extractBgImageUrl(styleStr) {
  if (!styleStr) return "";
  const match = styleStr.match(/background(?:-image)?\s*:\s*url\(\s*['"]?([^'")]+)['"]?\s*\)/i);
  return match ? match[1] : "";
}

export const htmlContent = {
  /**
   * Parses an HTML fragment and extracts all editable [data-cms] fields.
   * @param {string} html
   * @returns {{ fields: Array<object>, etag: string, hasEditableFields: boolean }}
   */
  extractFields(html) {
    if (!html || typeof html !== "string") {
      return { fields: [], etag: computeFileHash(""), hasEditableFields: false };
    }

    const doc = parse5.parseFragment(html, { sourceCodeLocationInfo: true });
    const fields = [];

    function walk(node) {
      if (!node) return;

      if (node.nodeName && node.attrs && node.sourceCodeLocation) {
        const attrMap = new Map(node.attrs.map((a) => [a.name.toLowerCase(), a.value]));
        const cmsKey = attrMap.get("data-cms");

        if (cmsKey) {
          const explicitType = attrMap.get("data-cms-type");
          const explicitLabel = attrMap.get("data-cms-label");
          const maxLen = attrMap.get("data-cms-max") ? parseInt(attrMap.get("data-cms-max"), 10) : null;
          const tagName = node.tagName ? node.tagName.toLowerCase() : "";

          let fieldType = explicitType;
          let fieldValue = "";
          let extra = {};

          if (tagName === "img") {
            fieldType = FIELD_TYPES.IMAGE;
            const src = attrMap.get("src") || "";
            const alt = attrMap.get("alt") || "";
            fieldValue = src;
            extra = { src, alt };
          } else if (attrMap.has("style") && /background(-image)?\s*:\s*url/i.test(attrMap.get("style"))) {
            fieldType = fieldType || FIELD_TYPES.BGIMAGE;
            fieldValue = extractBgImageUrl(attrMap.get("style"));
            extra = { url: fieldValue };
          } else {
            // Determine inner HTML range
            const loc = node.sourceCodeLocation;
            let innerHtml = "";

            if (loc.startTag && loc.endTag) {
              const startInner = loc.startTag.endOffset;
              const endInner = loc.endTag.startOffset;
              innerHtml = html.slice(startInner, endInner);
            } else if (loc.startOffset !== undefined && loc.endOffset !== undefined) {
              innerHtml = html.slice(loc.startOffset, loc.endOffset);
            }

            // Check if inner content contains rich formatting tags
            const hasRichTags = /<\s*(strong|em|b|i|br|span|u)\b[^>]*>/i.test(innerHtml);

            if (!fieldType) {
              fieldType = hasRichTags ? FIELD_TYPES.RICHTEXT : FIELD_TYPES.TEXT;
            }

            fieldValue = innerHtml.trim();
          }

          fields.push({
            key: cmsKey,
            type: fieldType || FIELD_TYPES.TEXT,
            label: explicitLabel || keyToLabel(cmsKey),
            value: fieldValue,
            maxLength: maxLen,
            tagName,
            extra,
          });
        }
      }

      if (node.childNodes && node.childNodes.length > 0) {
        node.childNodes.forEach(walk);
      }
    }

    walk(doc);

    return {
      fields,
      etag: computeFileHash(html),
      hasEditableFields: fields.length > 0,
    };
  },

  /**
   * Patches only the exact character spans of changed [data-cms] elements.
   * Preserves formatting, classes, scripts, comments, and spacing.
   * @param {string} originalHtml
   * @param {Record<string, any>} updates - map of { [key]: newValueOrObject }
   * @returns {string} The patched HTML string
   */
  patchFields(originalHtml, updates = {}) {
    if (!originalHtml) return "";
    if (!updates || Object.keys(updates).length === 0) return originalHtml;

    const doc = parse5.parseFragment(originalHtml, { sourceCodeLocationInfo: true });
    const replacements = []; // Array of { start: number, end: number, text: string }

    function walk(node) {
      if (!node) return;

      if (node.nodeName && node.attrs && node.sourceCodeLocation) {
        const attrMap = new Map(node.attrs.map((a) => [a.name.toLowerCase(), a.value]));
        const cmsKey = attrMap.get("data-cms");

        if (cmsKey && Object.prototype.hasOwnProperty.call(updates, cmsKey)) {
          const newVal = updates[cmsKey];
          const tagName = node.tagName ? node.tagName.toLowerCase() : "";
          const loc = node.sourceCodeLocation;

          if (tagName === "img") {
            // New val can be string (src) or object { src, alt }
            let newSrc = typeof newVal === "object" && newVal !== null ? newVal.src : newVal;
            let newAlt = typeof newVal === "object" && newVal !== null ? newVal.alt : undefined;

            if (newSrc !== undefined && loc.attrs && loc.attrs.src) {
              replacements.push({
                start: loc.attrs.src.startOffset,
                end: loc.attrs.src.endOffset,
                text: `src="${escapePlainText(newSrc)}"`,
              });
            }

            if (newAlt !== undefined && loc.attrs && loc.attrs.alt) {
              replacements.push({
                start: loc.attrs.alt.startOffset,
                end: loc.attrs.alt.endOffset,
                text: `alt="${escapePlainText(newAlt)}"`,
              });
            }
          } else if (attrMap.has("style") && /background(-image)?\s*:\s*url/i.test(attrMap.get("style"))) {
            const oldStyleAttr = attrMap.get("style");
            const newUrl = typeof newVal === "object" && newVal !== null ? newVal.url : newVal;

            if (newUrl && loc.attrs && loc.attrs.style) {
              const updatedStyle = oldStyleAttr.replace(
                /background(-image)?\s*:\s*url\(\s*['"]?([^'")]+)['"]?\s*\)/i,
                `background-image: url('${escapePlainText(newUrl)}')`
              );
              replacements.push({
                start: loc.attrs.style.startOffset,
                end: loc.attrs.style.endOffset,
                text: `style="${updatedStyle}"`,
              });
            }
          } else {
            // Text or RichText content replacement
            const explicitType = attrMap.get("data-cms-type");
            let isRich = explicitType === FIELD_TYPES.RICHTEXT;
            if (!explicitType && loc.startTag && loc.endTag) {
              const origInner = originalHtml.slice(loc.startTag.endOffset, loc.endTag.startOffset);
              isRich = /<\s*(strong|em|b|i|br|span|u)\b[^>]*>/i.test(origInner);
            }

            const sanitized = isRich
              ? sanitizeHtmlContent(String(newVal ?? ""))
              : escapePlainText(String(newVal ?? ""));

            if (loc.startTag && loc.endTag) {
              replacements.push({
                start: loc.startTag.endOffset,
                end: loc.endTag.startOffset,
                text: sanitized,
              });
            }
          }
        }
      }

      if (node.childNodes && node.childNodes.length > 0) {
        node.childNodes.forEach(walk);
      }
    }

    walk(doc);

    if (replacements.length === 0) return originalHtml;

    // Sort replacements from end to start (descending offset)
    // This ensures earlier string indices remain unaffected as we replace from the end!
    replacements.sort((a, b) => b.start - a.start);

    let patched = originalHtml;
    for (const r of replacements) {
      patched = patched.slice(0, r.start) + r.text + patched.slice(r.end);
    }

    return patched;
  },
};
