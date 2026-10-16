import Joi from "joi";

const pageId = Joi.string().trim().required().messages({
  "string.empty": "Page ID is required",
  "any.required": "Page ID is required",
});

const sectionId = Joi.string().trim().required().messages({
  "string.empty": "Section ID is required",
  "any.required": "Section ID is required",
});

export const getSectionContentSchema = {
  params: Joi.object({
    pageId,
    sectionId,
  }),
};

export const updateSectionContentSchema = {
  params: Joi.object({
    pageId,
    sectionId,
  }),
  body: Joi.object({
    updates: Joi.object().min(1).required().messages({
      "object.min": "At least one field update is required",
      "any.required": "Field updates are required",
    }),
    ifMatch: Joi.string().trim().allow(null, "").optional(),
  }),
};

export const undoSectionContentSchema = {
  params: Joi.object({
    pageId,
    sectionId,
  }),
};
