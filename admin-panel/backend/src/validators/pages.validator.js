import Joi from "joi";

export const getPageSchema = {
  params: Joi.object({
    pageId: Joi.string()
      .trim()
      .max(100)
      .pattern(/^[\w-]+$/)
      .required()
      .messages({ "string.pattern.base": "Page ID is invalid" }),
  }),
};
