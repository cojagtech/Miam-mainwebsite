const { validationResult } = require('express-validator');
const ApiError = require('../utils/apiError');

const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const details = result.array().map((error) => ({
    field: error.path,
    message: error.msg,
    value: error.value,
  }));

  return next(new ApiError(422, 'Request validation failed', details));
};

module.exports = validate;
