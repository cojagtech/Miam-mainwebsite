// Reads [data-cms] fields from a site component and patches them in place.
//
// Only the exact byte ranges of changed fields are rewritten (inner content, or one
// attribute), so the rest of the file — formatting, comments, scripts — stays identical.
//
// Field types:
//   text      element with only text inside; value is plain text (entities decoded,
//             whitespace collapsed) and is escaped again on save
//   richtext  element with tags inside (or data-cms-type="richtext"); value is HTML,
//             cleaned by the rich-text allow-list on save
//   image     <img>; value { src, alt }
//   bgimage   element with style="background-image:url(…)"; value is the URL

import * as parse5 from "parse5";
import { FIELD_TYPES } from "../constants/fieldTypes.js";
import { computeFileHash } from "../utils/hash.js";
import { escapeAttr, escapeText, sanitizeRichText } from "./sanitizer.provider.js";

const BG_URL = /background(?:-image)?\s*:\s*url\(\s*(['"]?)([^'")]+)\1\s*\)/i;

function keyToLabel(key) {
  return key
    .replace(/[-_]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

const collapse = (s) => s.replace(/\s+/g, " ").trim();

function textContent(node) {
  if (node.nodeName === "#text") return node.value;
  return (node.childNodes ?? []).map(textContent).join("");
}

const hasElementChild = (node) => (node.childNodes ?? []).some((c) => c.tagName);

function hasCmsDescendant(node) {
  return (node.childNodes ?? []).some(
    (c) => c.attrs?.some((a) => a.name === "data-cms") || hasCmsDescendant(c),
  );
}

// Walks the fragment and returns every [data-cms] element with what's needed to read and
// patch it. Elements that wrap other [data-cms] elements are skipped, since rewriting them
// would also rewrite the inner fields.
function collect(html) {
  const doc = parse5.parseFragment(html, { sourceCodeLocationInfo: true });
  const found = [];

  (function walk(node) {
    const attrs = node.attrs ? new Map(node.attrs.map((a) => [a.name.toLowerCase(), a.value])) : null;
    const key = attrs?.get("data-cms");

    if (key && node.sourceCodeLocation && !hasCmsDescendant(node)) {
      const tag = node.tagName.toLowerCase();
      const loc = node.sourceCodeLocation;
      const base = {
        key,
        tag,
        label: attrs.get("data-cms-label") || keyToLabel(key),
        maxLength: attrs.has("data-cms-max") ? Number.parseInt(attrs.get("data-cms-max"), 10) || null : null,
        node,
        attrs,
        loc,
      };

      if (tag === "img") {
        found.push({ ...base, type: FIELD_TYPES.IMAGE, value: { src: attrs.get("src") ?? "", alt: attrs.get("alt") ?? "" } });
      } else if (BG_URL.test(attrs.get("style") ?? "")) {
        found.push({ ...base, type: FIELD_TYPES.BGIMAGE, value: attrs.get("style").match(BG_URL)[2] });
      } else if (loc.startTag && loc.endTag) {
        const inner = html.slice(loc.startTag.endOffset, loc.endTag.startOffset);
        const rich = hasElementChild(node) || attrs.get("data-cms-type") === FIELD_TYPES.RICHTEXT;
        found.push({
          ...base,
          type: rich ? FIELD_TYPES.RICHTEXT : FIELD_TYPES.TEXT,
          value: rich ? inner.trim() : collapse(textContent(node)),
          inner,
        });
      }
    }
    (node.childNodes ?? []).forEach(walk);
  })(doc);

  return found;
}

const toPublic = ({ key, type, label, value, maxLength, tag }) => ({ key, type, label, value, maxLength, tagName: tag });

// Keeps the original leading/trailing whitespace around new inner content.
function wrapLikeOriginal(inner, content) {
  const lead = inner.match(/^\s*/)[0];
  const trail = inner.length > lead.length ? inner.match(/\s*$/)[0] : "";
  return lead + content + trail;
}

// Replace an existing attribute, or insert it right after the tag name.
function setAttr(field, name, value) {
  const attrLoc = field.loc.attrs?.[name];
  const text = `${name}="${escapeAttr(value)}"`;
  if (attrLoc) return { start: attrLoc.startOffset, end: attrLoc.endOffset, text };
  const at = field.loc.startTag.startOffset + 1 + field.tag.length;
  return { start: at, end: at, text: ` ${text}` };
}

export const htmlContent = {
  // → { fields: [{ key, type, label, value, maxLength, tagName }], etag, hasEditableFields }
  extractFields(html) {
    const fields = html ? collect(html).map(toPublic) : [];
    return { fields, etag: computeFileHash(html ?? ""), hasEditableFields: fields.length > 0 };
  },

  // True when `next` (as sent by the editor) is the same as the field's current value.
  isUnchanged(field, next) {
    switch (field.type) {
      case FIELD_TYPES.IMAGE:
        return (next.src ?? field.value.src) === field.value.src && (next.alt ?? field.value.alt) === field.value.alt;
      case FIELD_TYPES.TEXT:
        return collapse(String(next)) === field.value;
      default:
        return String(next).trim() === field.value;
    }
  },

  // `updates` must already be validated and contain only changed keys.
  patchFields(html, updates) {
    const replacements = [];

    for (const field of collect(html)) {
      if (!Object.hasOwn(updates, field.key)) continue;
      const next = updates[field.key];
      const { startTag, endTag } = field.loc;

      if (field.type === FIELD_TYPES.IMAGE) {
        if (next.src !== undefined) replacements.push(setAttr(field, "src", next.src));
        if (next.alt !== undefined) replacements.push(setAttr(field, "alt", next.alt));
      } else if (field.type === FIELD_TYPES.BGIMAGE) {
        const style = field.attrs.get("style").replace(BG_URL, (m) => m.replace(field.value, () => next));
        replacements.push(setAttr(field, "style", style));
      } else {
        const content = field.type === FIELD_TYPES.TEXT ? escapeText(collapse(String(next))) : sanitizeRichText(String(next).trim());
        replacements.push({ start: startTag.endOffset, end: endTag.startOffset, text: wrapLikeOriginal(field.inner, content) });
      }
    }

    // Apply from the end of the file backwards so earlier offsets stay valid.
    replacements.sort((a, b) => b.start - a.start);
    return replacements.reduce((out, r) => out.slice(0, r.start) + r.text + out.slice(r.end), html);
  },
};
