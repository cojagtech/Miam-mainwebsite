// The test edit applied to each field type — identical in node-engine.mjs and php-engine.php.
// Covers escaping (&, <, >, quotes), allowed tags with attributes, links with target, and
// content the sanitizer must drop (script, comment, svg).
export const TEXT_SUFFIX = ' Ed & <b>"q"</b>';
export const RICH_SUFFIX = ' <strong class="x">New</strong> &amp; <a href="/x" target="_blank">l</a><script>x()</script><!--c--><em style="color:red">e</em><svg><path/></svg>';
export const IMAGE_EDIT = { src: "/frontend/assets/image/test-edit.jpg", alt: 'Alt "q" & <x>' };
export const BG_EDIT = "/frontend/assets/image/test-bg.jpg";

export function edits(field) {
  switch (field.type) {
    case "text": return field.value + TEXT_SUFFIX;
    case "richtext": return field.value + RICH_SUFFIX;
    case "image": return IMAGE_EDIT;
    case "bgimage": return BG_EDIT;
  }
}
