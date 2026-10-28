<?php

declare(strict_types=1);

namespace Miam\Providers\Html;

// One node of the parsed tree: an element, a text node or a comment.
final class HtmlNode
{
    public const ELEMENT = 1;
    public const TEXT = 3;
    public const COMMENT = 8;

    public const NS_HTML = 'html';
    public const NS_SVG = 'svg';
    public const NS_MATHML = 'math';

    /** @var list<HtmlNode> */
    public array $children = [];
    public ?HtmlNode $parent = null;

    /** @var array<string, string> lower-case name => decoded value (first occurrence wins) */
    public array $attrs = [];
    /** @var array<string, array{0: int, 1: int}> attribute name => [start, end) byte offsets in the source */
    public array $attrLocs = [];
    /** @var array{0: int, 1: int}|null start tag [start, end) */
    public ?array $startTag = null;
    /** @var array{0: int, 1: int}|null matching end tag [start, end), when the element was closed by one */
    public ?array $endTag = null;

    public function __construct(
        public readonly int $type,
        public readonly string $tag = '',     // lower-case tag name for elements
        public readonly string $ns = self::NS_HTML,
        public string $value = '',            // text / comment content (decoded)
    ) {
    }

    public function isElement(): bool
    {
        return $this->type === self::ELEMENT;
    }

    public function is(string ...$tags): bool
    {
        return $this->type === self::ELEMENT && $this->ns === self::NS_HTML && in_array($this->tag, $tags, true);
    }
}
