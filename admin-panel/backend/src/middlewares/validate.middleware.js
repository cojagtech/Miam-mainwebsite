import { HTTP_STATUS } from "../constants/httpStatus.js";
import { MESSAGES } from "../constants/messages.js";
import { ApiError } from "../utils/ApiError.js";

const PARTS = ["params", "query", "body"];

// validate({ body, params, query }) — each a Joi schema.
// Cleaned values (trimmed, lowercased, defaults applied) are put on req.valid.<part>.
export const validate = (schema) => (req, res, next) => {
  const errors = [];
  req.valid = {};

  for (const part of PARTS) {
    if (!schema[part]) continue;
    const { value, error } = schema[part].validate(req[part] ?? {}, { abortEarly: false });
    if (error) {
      errors.push(
        ...error.details.map((d) => ({
          path: [part, ...d.path].join("."),
          message: d.message.replace(/"/g, ""),
        })),
      );
    } else {
      req.valid[part] = value;
    }
  }

  if (errors.length) {
    return next(new ApiError(HTTP_STATUS.UNPROCESSABLE_ENTITY, MESSAGES.VALIDATION_FAILED, errors));
  }
  next();
};
