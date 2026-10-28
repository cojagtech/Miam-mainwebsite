<?php
// HTML escaping and the rich-text allow-list (port of backend-node's sanitizer.provider.js).
//
// Rich text keeps the formatting the site's components already use: <strong>, <em>, <br>,
// <span class="…"> (accent colours, Material icons), inline style, and links. Everything else is
// unwrapped (its text kept), and scripts / embeds / SVG are dropped entirely.
//
// Difference from the Node version (on purpose): `id` and `data-*` attributes are kept. Page
// scripts look elements up by them (the donation amount, the "% raised" counters), and the
// Node version silently broke those when such a field was edited.

declare(strict_types=1);

namespace Miam\Providers;

use Miam\Providers\Html\HtmlNode;
use Miam\Providers\Html\HtmlParser;

final class Sanitizer
{
    private const ALLOWED_TAGS = ['b', 'strong', 'i', 'em', 'u', 'br', 'span', 'a', 'small', 'sup', 'sub'];
    private const DROP_WITH_CONTENT = ['script', 'style', 'iframe', 'object', 'embed', 'svg', 'math', 'template', 'noscript'];
    private const VOID_TAGS = ['br'];

    private const SAFE_CLASS = '/^[\w\s-]*$/';
    private const UNSAFE_STYLE = '/url\s*\(|expression\s*\(|javascript:|@import|[<>\\\\]/i';
    private const SAFE_HREF = '/^(https?:\/\/|mailto:|tel:|\/|#)/i';
    private const SAFE_ID = '/^[A-Za-z][\w:.-]*$/';
    private const DATA_ATTR = '/^data-[a-z0-9_.:-]+$/';

    // Text between tags.
    public static function escapeText(string $value): string
    {
        return str_replace(['&', '<', '>'], ['&amp;', '&lt;', '&gt;'], $value);
    }

    // Inside a double-quoted attribute.
    public static function escapeAttr(string $value): string
    {
        return str_replace(['&', '"', '<', '>'], ['&amp;', '&quot;', '&lt;', '&gt;'], $value);
    }

    public static function sanitizeRichText(string $input): string
    {
        if ($input === '') return '';
        return self::serialize(HtmlParser::parseFragment($input)->children);
    }

    /** @param list<HtmlNode> $nodes */
    private static function serialize(array $nodes): string
    {
        $html = '';
        foreach ($nodes as $node) {
            if ($node->type === HtmlNode::TEXT) {
                $html .= self::escapeText($node->value);
            } elseif ($node->type === HtmlNode::ELEMENT) {
                $tag = $node->tag;
                if (in_array($tag, self::DROP_WITH_CONTENT, true)) continue;
                $inner = self::serialize($node->children);
                if (!in_array($tag, self::ALLOWED_TAGS, true)) {
                    $html .= $inner; // unwrap unknown tags, keep their text
                } elseif (in_array($tag, self::VOID_TAGS, true)) {
                    $html .= "<$tag>";
                } else {
                    $html .= "<$tag" . self::cleanAttrs($tag, $node->attrs) . ">$inner</$tag>";
                }
            }
            // comments and other node types are dropped
        }
        return $html;
    }

    /** @param array<string, string> $attrs */
    private static function cleanAttrs(string $tag, array $attrs): string
    {
        $out = [];
        $hasTarget = false;
        foreach ($attrs as $name => $value) {
            $name = strtolower((string) $name);
            if ($name === 'class' && preg_match(self::SAFE_CLASS, $value)) {
                $out[] = ['class', $value];
            } elseif ($name === 'style' && !preg_match(self::UNSAFE_STYLE, $value)) {
                $out[] = ['style', $value];
            } elseif ($name === 'title') {
                $out[] = ['title', $value];
            } elseif ($name === 'id' && preg_match(self::SAFE_ID, $value)) {
                $out[] = ['id', $value];
            } elseif (preg_match(self::DATA_ATTR, $name)) {
                $out[] = [$name, $value];
            } elseif ($tag === 'a' && $name === 'href' && preg_match(self::SAFE_HREF, trim($value))) {
                $out[] = ['href', trim($value)];
            } elseif ($tag === 'a' && $name === 'target' && $value === '_blank') {
                $out[] = ['target', '_blank'];
                $hasTarget = true;
            }
        }
        if ($tag === 'a' && $hasTarget) $out[] = ['rel', 'noopener noreferrer'];
        return implode('', array_map(static fn ($a) => " {$a[0]}=\"" . self::escapeAttr($a[1]) . '"', $out));
    }
}
