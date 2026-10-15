import { randomUUID } from "node:crypto";

const VALID_ID = /^[\w-]{8,64}$/;

// Gives every request an id (reusing a sane incoming x-request-id) for logs and error responses.
export function requestId(req, res, next) {
  const incoming = req.get("x-request-id");
  req.id = incoming && VALID_ID.test(incoming) ? incoming : randomUUID();
  res.set("x-request-id", req.id);
  next();
}
