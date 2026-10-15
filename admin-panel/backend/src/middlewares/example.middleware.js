// middlewares/ — cross-cutting request handling.
// Real files: requestId.middleware.js, auth.middleware.js (JWT cookie -> req.admin),
//   originCheck.middleware.js, validate.middleware.js, upload.middleware.js (multer),
//   rateLimit.middleware.js, notFound.middleware.js, error.middleware.js (always last)

export function exampleMiddleware(req, res, next) {
  // attach something to req, or: next(new ApiError(401, "Unauthorized"))
  next();
}
