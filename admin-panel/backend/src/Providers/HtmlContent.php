<?php
// Reads [data-cms] fields from a site component and patches them in place
// (port of backend-node's htmlContent.provider.js, on top of Html\HtmlParser).
//
// Only the exact byte ranges of changed fields are rewritten (inner content, or one attribute),
// so the rest of the file — formatting, comments, scripts — stays identical.
//
// Field types:
//   text      element with only text inside; value is plain text (entities decoded, whitespace
//             collapsed) and is escaped again on save
//   richtext  element with tags inside (or data-cms-type="richtext"); value is HTML, cleaned by
//             the rich-text allow-list on save
//   image     <img>; value ['src' => …, 'alt' => …]
//   bgimage   element with style="background-image:url(…)"; value is the URL

declare(strict_types=1);

namespace Miam\Providers;

use Miam\Constants\FieldTypes;
use Miam\Providers\Html\HtmlNode;
use Miam\Providers\Html\HtmlParser;

final class HtmlContent
{
    private const BG_URL = '/background(?:-image)?\s*:\s*url\(\s*([\'"]?)([^\'")]+)\1\s*\)/i';

    // JavaScript's \s (what String.prototype.trim and /\s+/ treat as whitespace).
    private const JS_SPACE = '\t\n\x{0B}\f\r \x{00A0}\x{1680}\x{2000}-\x{200A}\x{2028}\x{2029}\x{202F}\x{205F}\x{3000}\x{FEFF}';

    // → ['fields' => [['key','type','label','value','maxLength','tagName']…], 'etag', 'hasEditableFields']
    public static function extractFields(string $html): array
    {
        $fields = $html !== '' ? array_map(self::toPublic(...), self::collect($html)) : [];
        return ['fields' => $fields, 'etag' => hash('sha256', $html), 'hasEditableFields' => count($fields) > 0];
    }

    // True when $next (as sent by the editor) is the same as the field's current value.
    public static function isUnchanged(array $field, mixed $next): bool
    {
        switch ($field['type']) {
            case FieldTypes::IMAGE:
                $next = (array) $next;
                return ($next['src'] ?? $field['value']['src']) === $field['value']['src']
                    && ($next['alt'] ?? $field['value']['alt']) === $field['value']['alt'];
            case FieldTypes::TEXT:
                return self::collapse((string) $next) === $field['value'];
            default:
                return self::jsTrim((string) $next) === $field['value'];
        }
    }

    // $updates must already be validated and contain only changed keys.
    public static function patchFields(string $html, array $updates): string
    {
        $replacements = [];

        foreach (self::collect($html) as $field) {
            if (!array_key_exists($field['key'], $updates)) continue;
            $next = $updates[$field['key']];

            if ($field['type'] === FieldTypes::IMAGE) {
                $next = (array) $next;
                if (array_key_exists('src', $next)) $replacements[] = self::setAttr($field, 'src', (string) $next['src']);
                if (array_key_exists('alt', $next)) $replacements[] = self::setAttr($field, 'alt', (string) $next['alt']);
            } elseif ($field['type'] === FieldTypes::BGIMAGE) {
                $style = preg_replace_callback(
                    self::BG_URL,
                    static function (array $m) use ($field, $next): string {
                        $at = strpos($m[0], $field['value']);
                        return $at === false ? $m[0] : substr_replace($m[0], (string) $next, $at, strlen($field['value']));
                    },
                    $field['attrs']['style'],
                    1,
                );
                $replacements[] = self::setAttr($field, 'style', $style);
            } else {
                $content = $field['type'] === FieldTypes::TEXT
                    ? Sanitizer::escapeText(self::collapse((string) $next))
                    : Sanitizer::sanitizeRichText(self::jsTrim((string) $next));
                $replacements[] = ['start' => $field['startTag'][1], 'end' => $field['endTag'][0], 'text' => self::wrapLikeOriginal($field['inner'], $content)];
            }
        }

        // Apply from the end of the file backwards so earlier offsets stay valid (stable sort).
        usort($replacements, static fn ($a, $b) => $b['start'] <=> $a['start']);
        foreach ($replacements as $r) {
            $html = substr($html, 0, $r['start']) . $r['text'] . substr($html, $r['end']);
        }
        return $html;
    }

    // Walks the fragment and returns every [data-cms] element with what's needed to read and
    // patch it. Elements that wrap other [data-cms] elements are skipped, since rewriting them
    // would also rewrite the inner fields.
    private static function collect(string $html): array
    {
        $found = [];
        $walk = static function (HtmlNode $node) use (&$walk, &$found, $html): void {
            if ($node->isElement()) {
                $key = $node->attrs['data-cms'] ?? '';
                if ($key !== '' && $node->startTag !== null && !self::hasCmsDescendant($node)) {
                    $attrs = $node->attrs;
                    $base = [
                        'key' => $key,
                        'tag' => $node->tag,
                        'label' => ($attrs['data-cms-label'] ?? '') !== '' ? $attrs['data-cms-label'] : self::keyToLabel($key),
                        'maxLength' => isset($attrs['data-cms-max']) ? self::parseIntOrNull($attrs['data-cms-max']) : null,
                        'attrs' => $attrs,
                        'attrLocs' => $node->attrLocs,
                        'startTag' => $node->startTag,
                        'endTag' => $node->endTag,
                    ];

                    if ($node->tag === 'img') {
                        $found[] = $base + ['type' => FieldTypes::IMAGE, 'value' => ['src' => $attrs['src'] ?? '', 'alt' => $attrs['alt'] ?? '']];
                    } elseif (preg_match(self::BG_URL, $attrs['style'] ?? '', $m)) {
                        $found[] = $base + ['type' => FieldTypes::BGIMAGE, 'value' => $m[2]];
                    } elseif ($node->endTag !== null) {
                        $inner = substr($html, $node->startTag[1], $node->endTag[0] - $node->startTag[1]);
                        $rich = self::hasElementChild($node) || ($attrs['data-cms-type'] ?? null) === FieldTypes::RICHTEXT;
                        $found[] = $base + [
                            'type' => $rich ? FieldTypes::RICHTEXT : FieldTypes::TEXT,
                            'value' => $rich ? self::jsTrim($inner) : self::collapse(self::textContent($node)),
                            'inner' => $inner,
                        ];
                    }
                }
            }
            foreach ($node->children as $child) $walk($child);
        };
        $walk(HtmlParser::parseFragment($html));
        return $found;
    }

    private static function toPublic(array $f): array
    {
        return ['key' => $f['key'], 'type' => $f['type'], 'label' => $f['label'], 'value' => $f['value'], 'maxLength' => $f['maxLength'], 'tagName' => $f['tag']];
    }

    // Replace an existing attribute, or insert it right after the tag name.
    private static function setAttr(array $field, string $name, string $value): array
    {
        $text = $name . '="' . Sanitizer::escapeAttr($value) . '"';
        if (isset($field['attrLocs'][$name])) {
            [$start, $end] = $field['attrLocs'][$name];
            return ['start' => $start, 'end' => $end, 'text' => $text];
        }
        $at = $field['startTag'][0] + 1 + strlen($field['tag']);
        return ['start' => $at, 'end' => $at, 'text' => " $text"];
    }

    // Keeps the original leading/trailing whitespace around new inner content.
    private static function wrapLikeOriginal(string $inner, string $content): string
    {
        preg_match('/^[' . self::JS_SPACE . ']*/u', $inner, $lead);
        $lead = $lead[0] ?? '';
        $trail = '';
        if (strlen($inner) > strlen($lead)) {
            preg_match('/[' . self::JS_SPACE . ']*$/u', $inner, $t);
            $trail = $t[0] ?? '';
        }
        return $lead . $content . $trail;
    }

    private static function textContent(HtmlNode $node): string
    {
        if ($node->type === HtmlNode::TEXT) return $node->value;
        $out = '';
        foreach ($node->children as $child) $out .= self::textContent($child);
        return $out;
    }

    private static function hasElementChild(HtmlNode $node): bool
    {
        foreach ($node->children as $child) {
            if ($child->isElement()) return true;
        }
        return false;
    }

    private static function hasCmsDescendant(HtmlNode $node): bool
    {
        foreach ($node->children as $child) {
            if (($child->isElement() && array_key_exists('data-cms', $child->attrs)) || self::hasCmsDescendant($child)) return true;
        }
        return false;
    }

    private static function keyToLabel(string $key): string
    {
        $label = preg_replace('/[-_]+/', ' ', $key);
        $label = preg_replace('/([a-z])([A-Z])/', '$1 $2', $label);
        $label = preg_replace_callback('/\b\w/', static fn ($m) => strtoupper($m[0]), $label);
        return self::jsTrim($label);
    }

    // parseInt(value, 10) || null
    private static function parseIntOrNull(string $value): ?int
    {
        if (!preg_match('/^[' . self::JS_SPACE . ']*([+-]?\d+)/u', $value, $m)) return null;
        $n = (int) $m[1];
        return $n === 0 ? null : $n;
    }

    public static function collapse(string $s): string
    {
        return self::jsTrim(preg_replace('/[' . self::JS_SPACE . ']+/u', ' ', $s) ?? $s);
    }

    public static function jsTrim(string $s): string
    {
        return preg_replace('/^[' . self::JS_SPACE . ']+|[' . self::JS_SPACE . ']+$/u', '', $s) ?? trim($s);
    }
}
