// Compares the Node and PHP content engines on every registry file.
//
//   node tests/compare/compare.mjs          (from admin-panel/backend; needs backend-node/node_modules)
//
// Checks, per file: the same fields (keys, types, labels, values, limits, tags), the same
// checksum, the same patched file for a test edit of each field and for all fields at once,
// "unchanged" detected for every field saved with its own value, and the same sanitizer output.
// Known, intended difference: the PHP sanitizer keeps id / data-* attributes (see Sanitizer.php),
// so fields whose current value has them are reported separately, not as failures.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const php = process.env.PHP || (process.platform === "win32" ? "C:/xampp/php/php.exe" : "php");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "miam-compare-"));
const nodeOut = path.join(tmp, "node.jsonl");
const phpOut = path.join(tmp, "php.jsonl");

execFileSync(process.execPath, [path.join(here, "node-engine.mjs"), nodeOut], { stdio: "inherit" });
execFileSync(php, [path.join(here, "php-engine.php"), phpOut], { stdio: "inherit" });

const read = (f) => fs.readFileSync(f, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const nodeRows = read(nodeOut);
const phpRows = new Map(read(phpOut).map((r) => [r.file, r]));

const failures = [];
const intended = [];
let fieldCount = 0;
const fail = (file, what, detail) => failures.push(`${file}: ${what}${detail ? `\n      ${detail}` : ""}`);
const hasIdOrData = (v) => /\s(id\s*=|data-[\w.:-]+(\s*=|[\s>/]))/i.test(v);

for (const n of nodeRows) {
  const p = phpRows.get(n.file);
  if (!p) { fail(n.file, "missing in PHP output"); continue; }
  fieldCount += n.fields.length;

  if (n.etag !== p.etag) fail(n.file, "checksum differs");
  if (n.fields.length !== p.fields.length) {
    fail(n.file, `field count ${n.fields.length} (node) vs ${p.fields.length} (php)`,
      `node: ${n.fields.map((f) => f.key).join(",")}\n      php:  ${p.fields.map((f) => f.key).join(",")}`);
    continue;
  }
  n.fields.forEach((nf, i) => {
    const pf = p.fields[i];
    for (const k of ["key", "type", "label", "maxLength", "tagName"]) {
      if (nf[k] !== pf[k]) fail(n.file, `field ${nf.key}: ${k} ${JSON.stringify(nf[k])} vs ${JSON.stringify(pf[k])}`);
    }
    if (JSON.stringify(nf.value) !== JSON.stringify(pf.value)) {
      fail(n.file, `field ${nf.key}: value differs`, `node: ${JSON.stringify(nf.value).slice(0, 200)}\n      php:  ${JSON.stringify(pf.value).slice(0, 200)}`);
    }
    const intendedDiff = nf.type === "richtext" && hasIdOrData(nf.value);
    if (n.single[nf.key] !== p.single[nf.key]) {
      if (intendedDiff) intended.push(`${n.file}:${nf.key} (edit keeps id/data-*)`);
      else fail(n.file, `field ${nf.key}: patched file differs`);
    }
    if (p.unchanged[nf.key] !== true) fail(n.file, `field ${nf.key}: not detected as unchanged`);
    if (nf.type === "richtext" && n.sanitized[nf.key] !== p.sanitized[nf.key]) {
      if (intendedDiff) intended.push(`${n.file}:${nf.key} (sanitizer keeps id/data-*)`);
      else fail(n.file, `field ${nf.key}: sanitizer differs`, `node: ${n.sanitized[nf.key].slice(0, 200)}\n      php:  ${p.sanitized[nf.key].slice(0, 200)}`);
    }
  });
  const fileHasIntended = n.fields.some((f) => f.type === "richtext" && hasIdOrData(f.value));
  if (n.all !== p.all && !fileHasIntended) fail(n.file, "patched file differs when all fields are edited at once");
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`files: ${nodeRows.length}, fields: ${fieldCount}`);
console.log(`intended differences (id / data-* kept): ${intended.length}`);
intended.forEach((d) => console.log(`  · ${d}`));
console.log(failures.length ? `\nFAILED (${failures.length}):` : "\nAll checks passed.");
failures.slice(0, 60).forEach((f) => console.log(`  ✗ ${f}`));
process.exitCode = failures.length ? 1 : 0;
