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

// Optional hooks, set by the logged-in app (not the login page):
//   onSuccess()             — any successful call (the server renewed the session)
//   onSessionEnded(error)   — a 401 because the session ended or access was revoked
const hooks = { onSuccess: null, onSessionEnded: null };

export function setHttpHooks(newHooks) {
  Object.assign(hooks, newHooks);
}

async function request(method, path, body) {
  // FormData (file uploads): the browser sets the multipart Content-Type itself.
  const isJson = body !== undefined && !(body instanceof FormData);
  let res;
  try {
    res = await fetch(CONFIG.API_BASE + path, {
      method,
      credentials: "include",
      headers: isJson ? { "Content-Type": "application/json" } : undefined,
      body: isJson ? JSON.stringify(body) : body,
    });
  } catch {
    throw new HttpError(0, { message: "Can't reach the server. Check your connection and try again." });
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const error = new HttpError(res.status, data);
    if (res.status === 401) hooks.onSessionEnded?.(error);
    throw error;
  }
  hooks.onSuccess?.();
  return data;
}

export const http = {
  get: (path) => request("GET", path),
  post: (path, body = {}) => request("POST", path, body),
  put: (path, body = {}) => request("PUT", path, body),
  patch: (path, body = {}) => request("PATCH", path, body),
  delete: (path) => request("DELETE", path),
};
