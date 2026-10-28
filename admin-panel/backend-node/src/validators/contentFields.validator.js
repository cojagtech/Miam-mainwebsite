// Checks submitted values against the [data-cms] fields actually present in the file.
// (Request shape is checked by content.validator.js; this needs the file, so the service
// calls it after reading.)

import { FIELD_LIMITS, FIELD_TYPES, IMAGE_URL } from "../constants/fieldTypes.js";

const IMAGE_URL_MESSAGE = "Must be a path under /frontend/assets/ or an https:// URL, without spaces or quotes";

// Returns [{ path, message }]; empty when everything is valid.
export function validateFieldUpdates(fields, updates) {
  const byKey = new Map(fields.map((f) => [f.key, f]));
  const errors = [];
  const fail = (key, message, sub = "") => errors.push({ path: `updates.${key}${sub}`, message });

  for (const [key, value] of Object.entries(updates)) {
    const field = byKey.get(key);
    if (!field) {
      fail(key, "This field doesn't exist in the section (the file may have changed — reload)");
      continue;
    }

    switch (field.type) {
      case FIELD_TYPES.TEXT:
      case FIELD_TYPES.RICHTEXT: {
        const max = field.maxLength ?? (field.type === FIELD_TYPES.TEXT ? FIELD_LIMITS.TEXT_MAX : FIELD_LIMITS.RICHTEXT_MAX);
        if (typeof value !== "string") fail(key, "Must be text");
        else if (!value.trim()) fail(key, `${field.label} can't be empty`);
        else if (value.length > max) fail(key, `${field.label} can be at most ${max} characters`);
        break;
      }

      case FIELD_TYPES.IMAGE: {
        if (typeof value !== "object" || value === null || Array.isArray(value)) {
          fail(key, "Must be { src, alt }");
          break;
        }
        const extra = Object.keys(value).filter((k) => k !== "src" && k !== "alt");
        if (extra.length) fail(key, `Unknown properties: ${extra.join(", ")}`);
        if (value.src !== undefined && (typeof value.src !== "string" || value.src.length > FIELD_LIMITS.URL_MAX || !IMAGE_URL.test(value.src))) {
          fail(key, IMAGE_URL_MESSAGE, ".src");
        }
        const alt = value.alt ?? field.value.alt;
        if (typeof alt !== "string" || !alt.trim()) fail(key, "Describe the image (alt text) for screen readers", ".alt");
        else if (alt.length > FIELD_LIMITS.ALT_MAX) fail(key, `Alt text can be at most ${FIELD_LIMITS.ALT_MAX} characters`, ".alt");
        break;
      }

      case FIELD_TYPES.BGIMAGE:
        if (typeof value !== "string" || value.length > FIELD_LIMITS.URL_MAX || !IMAGE_URL.test(value)) fail(key, IMAGE_URL_MESSAGE);
        break;

      default:
        fail(key, "Unsupported field type");
    }
  }

  return errors;
}
