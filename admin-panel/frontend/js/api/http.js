import { CONFIG } from "../config/config.js";

// Error thrown for any non-2xx response. `errors` holds field errors from the validator
// ([{ path: "body.email", message }]) and `details` extras like { retryAfter, attemptsLeft }.
export class HttpError extends Error {
  constructor(status, body) {
    super(body?.message || `Request failed (${status})`);
    this.name = "HttpError";
    this.status = status;
    this.errors = body?.errors ?? [];
    this.details = body?.details ?? {};
  }
}

async function request(method, path, body) {
  let res;
  try {
    res = await fetch(CONFIG.API_BASE + path, {
      method,
      credentials: "include",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new HttpError(0, { message: "Can't reach the server. Check your connection and try again." });
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) throw new HttpError(res.status, data);
  return data;
}

export const http = {
  get: (path) => request("GET", path),
  post: (path, body = {}) => request("POST", path, body),
  put: (path, body = {}) => request("PUT", path, body),
  delete: (path) => request("DELETE", path),
};
