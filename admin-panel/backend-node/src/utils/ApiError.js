// Thrown anywhere in the app; error.middleware turns it into a JSON response.
// `details` carries extra machine-readable info (e.g. { retryAfter: 42 }).
export class ApiError extends Error {
  constructor(statusCode, message, errors = [], details = undefined) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.errors = errors;
    this.details = details;
  }
}
