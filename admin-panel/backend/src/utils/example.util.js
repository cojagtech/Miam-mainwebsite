// utils/ — small pure helpers with no app state.
// Real files: ApiError.js, ApiResponse.js, asyncHandler.js, logger.js (pino), paths.js, hash.js, slugify.js

export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
