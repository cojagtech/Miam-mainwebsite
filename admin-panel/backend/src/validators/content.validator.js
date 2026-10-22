import Joi from "joi";

const id = (label) =>
  Joi.string()
    .trim()
    .max(100)
    .pattern(/^[\w-]+$/)
    .required()
    .messages({ "string.pattern.base": `${label} is invalid`, "any.required": `${label} is required` });

const sectionParams = Joi.object({ pageId: id("Page ID"), sectionId: id("Section ID") });

// The checksum the editor loaded; a save or restore is refused (409) if the file changed since.
const ifMatch = Joi.string()
  .hex()
  .length(64)
  .required()
  .messages({ "any.required": "The section's checksum (ifMatch) is required — reload and try again" });

export const getSectionContentSchema = { params: sectionParams };

export const updateSectionContentSchema = {
  params: sectionParams,
  body: Joi.object({
    // Values are checked against the file's actual fields in contentFields.validator.js.
    updates: Joi.object()
      .pattern(/^[\w-]{1,100}$/, Joi.alternatives(Joi.string(), Joi.object()))
      .min(1)
      .max(200)
      .required()
      .messages({ "object.min": "Nothing to save — no fields were changed" }),
    ifMatch,
  }),
};

export const historySchema = { params: sectionParams };

export const restoreSchema = {
  params: sectionParams.keys({ backupId: Joi.string().guid().required() }),
  body: Joi.object({ ifMatch }),
};
