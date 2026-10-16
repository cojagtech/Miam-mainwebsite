// admin-panel/backend/src/constants/fieldTypes.js
// Allowed content field types for CMS elements.

export const FIELD_TYPES = Object.freeze({
  TEXT: "text",
  RICHTEXT: "richtext",
  IMAGE: "image",
  BGIMAGE: "bgimage",
});

export const ALLOWED_RICHTEXT_TAGS = Object.freeze([
  "b",
  "i",
  "strong",
  "em",
  "br",
  "span",
  "u",
]);
