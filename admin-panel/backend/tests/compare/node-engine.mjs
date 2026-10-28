// Runs the Node content engine (backend-node) over every registry file and writes the results
// as JSON lines, for compare.mjs. Usage: node node-engine.mjs <out.jsonl>
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { edits } from "./edits.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const adminPanel = path.resolve(here, "../../..");
const site = path.resolve(adminPanel, "../frontend");
const { htmlContent } = await import(pathToFileURL(path.join(adminPanel, "backend-node/src/providers/htmlContent.provider.js")));
const { sanitizeRichText } = await import(pathToFileURL(path.join(adminPanel, "backend-node/src/providers/sanitizer.provider.js")));

const sha = (s) => createHash("sha256").update(s).digest("hex");
const registry = JSON.parse(fs.readFileSync(path.join(adminPanel, "backend/registry/pages.json"), "utf8"));
const files = new Set();
(function walk(nodes) {
  for (const n of nodes) {
    (n.sections || []).forEach((s) => files.add(s.file));
    walk(n.children || []);
    walk(n.subpages || []);
  }
})(registry);

const out = fs.createWriteStream(process.argv[2]);
for (const file of [...files].sort()) {
  const html = fs.readFileSync(path.join(site, file), "utf8");
  const { fields, etag } = htmlContent.extractFields(html);
  const all = {};
  const single = {};
  const unchanged = {};
  const sanitized = {};
  for (const f of fields) {
    const e = edits(f);
    all[f.key] = e;
    single[f.key] = sha(htmlContent.patchFields(html, { [f.key]: e }));
    unchanged[f.key] = htmlContent.isUnchanged(f, f.value);
    if (f.type === "richtext") sanitized[f.key] = sanitizeRichText(f.value);
  }
  out.write(JSON.stringify({ file, etag, fields, single, all: sha(htmlContent.patchFields(html, all)), unchanged, sanitized }) + "\n");
}
out.end();
