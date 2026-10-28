// Content field types for [data-cms] elements (see providers/htmlContent.provider.js).

export const FIELD_TYPES = Object.freeze({
  TEXT: "text",
  RICHTEXT: "richtext",
  IMAGE: "image",
  BGIMAGE: "bgimage",
});

// Defaults when an element has no data-cms-max.
export const FIELD_LIMITS = Object.freeze({
  TEXT_MAX: 2000,
  RICHTEXT_MAX: 20000,
  ALT_MAX: 300,
  URL_MAX: 500,
});

// Images must live in the site's assets folder or be an https URL. No quotes, brackets,
// backslashes or whitespace, so a value can never break out of an attribute or CSS url().
export const IMAGE_URL = /^(\/frontend\/assets\/|https:\/\/)[^\s"'()<>\\]+$/i;
