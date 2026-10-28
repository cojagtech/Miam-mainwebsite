import Joi from "joi";

const email = Joi.string()
  .trim()
  .lowercase()
  .max(254)
  .email({ tlds: { allow: false } })
  .required()
  .messages({
    "string.email": "Enter a valid email address",
    "string.empty": "Email is required",
    "any.required": "Email is required",
  });

const name = Joi.string()
  .trim()
  .min(2)
  .max(80)
  .pattern(/^[\p{L}\p{M} .'-]+$/u)
  .required()
  .messages({
    "string.pattern.base": "Name can only contain letters, spaces and . ' -",
    "string.min": "Name must be at least 2 characters",
    "string.empty": "Name is required",
    "any.required": "Name is required",
  });

const otp = Joi.string()
  .trim()
  .pattern(/^\d{6}$/)
  .required()
  .messages({
    "string.pattern.base": "Code must be 6 digits",
    "string.empty": "Code is required",
    "any.required": "Code is required",
  });

export const signupRequestSchema = { body: Joi.object({ name, email }) };
export const loginRequestSchema = { body: Joi.object({ email }) };
export const verifyOtpSchema = { body: Joi.object({ email, otp }) };
