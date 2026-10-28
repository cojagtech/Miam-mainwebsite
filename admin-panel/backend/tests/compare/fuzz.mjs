// Random-markup comparison of the Node (parse5) and PHP content engines.
//
//   node tests/compare/fuzz.mjs [count] [seed]      (default 3000 fragments, seed 1)
//
// Generates fragments with misnested and unclosed tags, stray end tags, implied end tags,
// formatting elements, SVG, void elements, raw text, comments, entities and CRLF, puts data-cms on
// random elements, and requires both engines to report the same fields and produce the same
// file for an edit of each field. Complements compare.mjs, which uses the real site files.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { edits } from "./edits.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const adminPanel = path.resolve(here, "../../..");
const { htmlContent } = await import(pathToFileURL(path.join(adminPanel, "backend-node/src/providers/htmlContent.provider.js")));
const php = process.env.PHP || (process.platform === "win32" ? "C:/xampp/php/php.exe" : "php");
const COUNT = Number(process.argv[2] || 3000);
let seed = Number(process.argv[3] || 1);
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (a) => a[Math.floor(rand() * a.length)];
const sha = (s) => createHash("sha256").update(s).digest("hex");

const BLOCK = ["div", "p", "section", "article", "h2", "h3", "li", "ul", "blockquote", "figure", "figcaption", "header", "footer", "nav", "details", "summary", "button", "form", "label", "dd", "dt"];
const INLINE = ["span", "em", "strong", "b", "i", "u", "small", "a", "font", "nobr", "code", "sub", "sup"];
const VOID = ["br", "img", "input", "hr", "meta", "link", "source", "wbr"];
const TEXTS = ["Hello", "A &amp; B", "caf&eacute;", "&nbsp;x&nbsp;", "&copy 2024", "&notit; here", "it&#8217;s", "&#x1F600;", "a < b", "x & y", "&lt;tag&gt;", "line\r\nbreak", "  spaced   out  ", "Mïam ₹", "&amp", "&#128;"];
let keyN = 0;

function attrs(withCms) {
  const out = [];
  if (rand() < 0.5) out.push(`class="${pick(["a", "b c", "x-y"])}"`);
  if (rand() < 0.2) out.push(`style="${pick(["color:red", "background-image:url('/frontend/assets/x.jpg')", "background: url(/frontend/assets/y.png) no-repeat"])}"`);
  if (rand() < 0.15) out.push(pick(["id=main", "data-x='1'", "title=\"t &amp; t\"", "hidden", "alt = ' spaced '"]));
  if (withCms) {
    out.push(`data-cms="k${keyN++}"`);
    if (rand() < 0.3) out.push(`data-cms-label="${pick(["Label", "Hero &amp; more", ""])}"`);
    if (rand() < 0.2) out.push(`data-cms-max="${pick(["120", "0", "50px", " 7"])}"`);
    if (rand() < 0.1) out.push('data-cms-type="richtext"');
  }
  return out.length ? " " + out.join(rand() < 0.1 ? "\r\n  " : " ") : "";
}

function node(depth) {
  const r = rand();
  if (depth > 4 || r < 0.25) return pick(TEXTS);
  if (r < 0.3) return `<!-- ${pick(["c", "x -- y", ""])} -->`;
  if (r < 0.38) {
    const v = pick(VOID);
    const cms = v === "img" && rand() < 0.6;
    return `<${v}${attrs(cms)}${v === "img" && !/src=/.test("") ? ` src="/frontend/assets/i${keyN}.jpg"` : ""}${rand() < 0.3 ? " /" : ""}>`;
  }
  if (r < 0.42) return `</${pick([...BLOCK, ...INLINE])}>`; // stray end tag
  if (r < 0.45) return `<svg viewBox="0 0 10 10"${attrs(rand() < 0.2)}><path d="M0 0"/>${rand() < 0.5 ? `<text${attrs(rand() < 0.4)}>${pick(TEXTS)}</text>` : ""}<circle r="1"></circle></svg>`;
  if (r < 0.47) return pick([`<script>if (a < b) { x = "</div>"; }</script>`, `<style>.a > .b { color: red }</style>`, `<textarea>\r\n${pick(TEXTS)}</textarea>`, `<title>${pick(TEXTS)}</title>`]);
  const tag = rand() < 0.5 ? pick(BLOCK) : pick(INLINE);
  const children = Array.from({ length: Math.floor(rand() * 4) }, () => node(depth + 1)).join(rand() < 0.3 ? "\r\n" : "");
  const close = rand() < 0.8 ? `</${rand() < 0.9 ? tag : pick(INLINE)}>` : "";
  return `<${tag}${attrs(rand() < 0.45)}>${children}${close}`;
}

const cases = Array.from({ length: COUNT }, () => {
  keyN = 0;
  return Array.from({ length: 1 + Math.floor(rand() * 4) }, () => node(0)).join(rand() < 0.5 ? "\r\n" : "");
});

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "miam-fuzz-"));
const inFile = path.join(tmp, "cases.json");
const outFile = path.join(tmp, "php.jsonl");
fs.writeFileSync(inFile, JSON.stringify(cases));
execFileSync(php, [path.join(here, "fuzz.php"), inFile, outFile], { stdio: "inherit" });
const phpRows = fs.readFileSync(outFile, "utf8").trim().split("\n").map((l) => JSON.parse(l));

let failed = 0;
let fieldTotal = 0;
const typeCount = {};
cases.forEach((html, i) => {
  const { fields } = htmlContent.extractFields(html);
  fieldTotal += fields.length;
  for (const f of fields) typeCount[f.type] = (typeCount[f.type] || 0) + 1;
  const single = {};
  for (const f of fields) {
    // Edits that contain id/data-* are intended to differ; the shared edits don't add any,
    // but a field's current value might.
    single[f.key] = /\s(id\s*=|data-[\w.:-]+(\s*=|[\s>/]))/i.test(typeof f.value === "string" ? f.value : "")
      ? "skip"
      : sha(htmlContent.patchFields(html, { [f.key]: edits(f) }));
  }
  const p = phpRows[i];
  const same = JSON.stringify(fields) === JSON.stringify(p.fields)
    && Object.entries(single).every(([k, v]) => v === "skip" || v === p.single[k]);
  if (!same && failed++ < 5) {
    console.log(`\n✗ case ${i}:\n${JSON.stringify(html)}`);
    console.log(` node: ${JSON.stringify(fields).slice(0, 600)}`);
    console.log(` php:  ${JSON.stringify(p.fields).slice(0, 600)}`);
    for (const [k, v] of Object.entries(single)) if (v !== "skip" && v !== p.single[k]) console.log(` patch differs for ${k}`);
  }
});
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n${COUNT} random fragments, ${fieldTotal} fields ${JSON.stringify(typeCount)}: ${COUNT - failed} identical, ${failed} different`);
process.exitCode = failed ? 1 : 0;
