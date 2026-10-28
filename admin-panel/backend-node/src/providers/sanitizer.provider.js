// HTML escaping and the rich-text allow-list.
//
// Rich text keeps the formatting the site's components already use: <strong>, <em>, <br>,
// <span class="…"> (accent colours, Material icons), inline style, and links. Everything
// else is unwrapped (its text kept), and scripts / embeds / SVG are dropped entirely.

import * as parse5 from "parse5";

const ALLOWED_TAGS = new Set(["b", "strong", "i", "em", "u", "br", "span", "a", "small", "sup", "sub"]);
const DROP_WITH_CONTENT = new Set(["script", "style", "iframe", "object", "embed", "svg", "math", "template", "noscript"]);
const VOID_TAGS = new Set(["br"]);

const SAFE_CLASS = /^[\w\s-]*$/;
const UNSAFE_STYLE = /url\s*\(|expression\s*\(|javascript:|@import|[<>\\]/i;
const SAFE_HREF = /^(https?:\/\/|mailto:|tel:|\/|#)/i;

// Text between tags.
export function escapeText(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Inside a double-quoted attribute.
export function escapeAttr(value) {
  return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function cleanAttrs(tag, attrs) {
  const out = [];
  for (const { name, value } of attrs) {
    const attr = name.toLowerCase();
    if (attr === "class" && SAFE_CLASS.test(value)) out.push(["class", value]);
    else if (attr === "style" && !UNSAFE_STYLE.test(value)) out.push(["style", value]);
    else if (attr === "title") out.push(["title", value]);
    else if (tag === "a" && attr === "href" && SAFE_HREF.test(value.trim())) out.push(["href", value.trim()]);
    else if (tag === "a" && attr === "target" && value === "_blank") out.push(["target", "_blank"]);
  }
  if (tag === "a" && out.some(([n]) => n === "target")) out.push(["rel", "noopener noreferrer"]);
  return out.map(([n, v]) => ` ${n}="${escapeAttr(v)}"`).join("");
}

function serialize(nodes) {
  let html = "";
  for (const node of nodes) {
    if (node.nodeName === "#text") {
      html += escapeText(node.value);
    } else if (node.tagName) {
      const tag = node.tagName.toLowerCase();
      if (DROP_WITH_CONTENT.has(tag)) continue;
      const inner = serialize(node.childNodes ?? []);
      if (!ALLOWED_TAGS.has(tag)) {
        html += inner; // unwrap unknown tags, keep their text
      } else if (VOID_TAGS.has(tag)) {
        html += `<${tag}>`;
      } else {
        html += `<${tag}${cleanAttrs(tag, node.attrs ?? [])}>${inner}</${tag}>`;
      }
    }
    // comments and other node types are dropped
  }
  return html;
}

export function sanitizeRichText(input) {
  if (typeof input !== "string" || !input) return "";
  return serialize(parse5.parseFragment(input).childNodes);
}
