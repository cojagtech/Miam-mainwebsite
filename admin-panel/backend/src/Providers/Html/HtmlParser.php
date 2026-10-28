<?php
// HTML fragment parser with source offsets — the subset of the HTML5 parsing algorithm that the
// site's component files use, written to give the same tree and locations as parse5's
// parseFragment(html, { sourceCodeLocationInfo: true }) (which the Node backend used).
//
// Why not PHP's DOMDocument: it can't report where each tag sits in the file, and re-saving
// through it reformats the whole file. The content engine needs exact byte offsets so it can
// rewrite only the changed text.
//
// Covered, as in parse5 (fragment parsing with a <template> context):
//   tokenizer: tags and attributes with offsets, comments, doctype, character references,
//              raw text (script, style, iframe, noscript, xmp, noembed, noframes),
//              RCDATA (title, textarea), CR/LF normalisation of values
//   tree:      "in template" → "in body" modes, implied end tags (p, li, dd/dt, headings…),
//              void elements, active formatting elements + the adoption agency algorithm,
//              SVG / MathML foreign content and integration points
//   locations: start tag and attribute offsets; an element gets an end tag location only when
//              it is popped while processing an end tag of the same name (parse5's rule)
// Not covered (no such markup in the site): tables, <select> modes, <template> contents,
// script-data escape states. The content engine re-checks every patch, so an unexpected
// construct makes a save fail safely instead of damaging a file.
//
// All offsets are byte offsets into the original string.

declare(strict_types=1);

namespace Miam\Providers\Html;

final class HtmlParser
{
    private const VOID_IN_HEAD = ['base', 'basefont', 'bgsound', 'link', 'meta'];
    private const FORMATTING = ['i', 's', 'b', 'u', 'em', 'tt', 'big', 'code', 'font', 'small', 'strike', 'strong'];
    private const ADDRESS_GROUP = ['p', 'dl', 'ol', 'ul', 'div', 'dir', 'nav', 'main', 'menu', 'aside', 'center', 'figure', 'footer', 'header', 'hgroup', 'dialog', 'details', 'address', 'article', 'search', 'section', 'summary', 'fieldset', 'blockquote', 'figcaption'];
    private const HEADINGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];
    private const AREA_GROUP = ['br', 'img', 'wbr', 'area', 'embed', 'keygen'];
    private const HEAD_GROUP = ['base', 'link', 'meta', 'style', 'title', 'script', 'bgsound', 'basefont', 'template'];
    private const IGNORED_IN_BODY = ['col', 'th', 'td', 'tr', 'head', 'frame', 'tbody', 'tfoot', 'thead', 'caption', 'colgroup'];
    private const ADDRESS_END_GROUP = ['dl', 'ul', 'ol', 'dir', 'div', 'nav', 'pre', 'main', 'menu', 'aside', 'button', 'center', 'figure', 'footer', 'header', 'hgroup', 'dialog', 'address', 'article', 'details', 'search', 'section', 'summary', 'listing', 'fieldset', 'blockquote', 'figcaption'];
    private const AA_END_TAGS = ['a', 'b', 'i', 's', 'u', 'em', 'tt', 'big', 'code', 'font', 'nobr', 'small', 'strike', 'strong'];

    private const IMPLIED_END = ['dd', 'dt', 'li', 'optgroup', 'option', 'p', 'rb', 'rp', 'rt', 'rtc'];
    private const IMPLIED_END_THOROUGH = ['dd', 'dt', 'li', 'optgroup', 'option', 'p', 'rb', 'rp', 'rt', 'rtc', 'caption', 'colgroup', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr'];
    private const SCOPING = ['applet', 'caption', 'html', 'marquee', 'object', 'table', 'td', 'template', 'th'];
    private const SCOPING_MATHML = ['annotation-xml', 'mi', 'mn', 'mo', 'ms', 'mtext'];
    private const SCOPING_SVG = ['desc', 'foreignobject', 'title'];

    private const SPECIAL_HTML = ['address', 'applet', 'area', 'article', 'aside', 'base', 'basefont', 'bgsound', 'blockquote', 'body', 'br', 'button', 'caption', 'center', 'col', 'colgroup', 'dd', 'details', 'dir', 'div', 'dl', 'dt', 'embed', 'fieldset', 'figcaption', 'figure', 'footer', 'form', 'frame', 'frameset', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'head', 'header', 'hgroup', 'hr', 'html', 'iframe', 'img', 'input', 'keygen', 'li', 'link', 'listing', 'main', 'marquee', 'menu', 'meta', 'nav', 'noembed', 'noframes', 'noscript', 'object', 'ol', 'p', 'param', 'plaintext', 'pre', 'script', 'search', 'section', 'select', 'source', 'style', 'summary', 'table', 'tbody', 'td', 'template', 'textarea', 'tfoot', 'th', 'thead', 'title', 'tr', 'track', 'ul', 'wbr', 'xmp'];

    private const EXITS_FOREIGN = ['b', 'big', 'blockquote', 'body', 'br', 'center', 'code', 'dd', 'div', 'dl', 'dt', 'em', 'embed', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'head', 'hr', 'i', 'img', 'li', 'listing', 'menu', 'meta', 'nobr', 'ol', 'p', 'pre', 'ruby', 's', 'small', 'span', 'strong', 'strike', 'sub', 'sup', 'table', 'tt', 'u', 'ul', 'var'];

    // Named references a browser decodes even without the trailing ";".
    private const LEGACY_ENTITIES = ['AElig', 'AMP', 'Aacute', 'Acirc', 'Agrave', 'Aring', 'Atilde', 'Auml', 'COPY', 'Ccedil', 'ETH', 'Eacute', 'Ecirc', 'Egrave', 'Euml', 'GT', 'Iacute', 'Icirc', 'Igrave', 'Iuml', 'LT', 'Ntilde', 'Oacute', 'Ocirc', 'Ograve', 'Oslash', 'Otilde', 'Ouml', 'QUOT', 'REG', 'THORN', 'Uacute', 'Ucirc', 'Ugrave', 'Uuml', 'Yacute', 'aacute', 'acirc', 'acute', 'aelig', 'agrave', 'amp', 'aring', 'atilde', 'auml', 'brvbar', 'ccedil', 'cedil', 'cent', 'copy', 'curren', 'deg', 'divide', 'eacute', 'ecirc', 'egrave', 'eth', 'euml', 'frac12', 'frac14', 'frac34', 'gt', 'iacute', 'icirc', 'iexcl', 'igrave', 'iquest', 'iuml', 'laquo', 'lt', 'macr', 'micro', 'middot', 'nbsp', 'not', 'ntilde', 'oacute', 'ocirc', 'ograve', 'ordf', 'ordm', 'oslash', 'otilde', 'ouml', 'para', 'plusmn', 'pound', 'quot', 'raquo', 'reg', 'sect', 'shy', 'sup1', 'sup2', 'sup3', 'szlig', 'thorn', 'times', 'uacute', 'ucirc', 'ugrave', 'uml', 'uuml', 'yacute', 'yen', 'yuml'];

    // Numeric references 0x80–0x9F mean windows-1252 characters.
    private const C1_REPLACEMENTS = [0x80 => 0x20AC, 0x82 => 0x201A, 0x83 => 0x0192, 0x84 => 0x201E, 0x85 => 0x2026, 0x86 => 0x2020, 0x87 => 0x2021, 0x88 => 0x02C6, 0x89 => 0x2030, 0x8A => 0x0160, 0x8B => 0x2039, 0x8C => 0x0152, 0x8E => 0x017D, 0x91 => 0x2018, 0x92 => 0x2019, 0x93 => 0x201C, 0x94 => 0x201D, 0x95 => 0x2022, 0x96 => 0x2013, 0x97 => 0x2014, 0x98 => 0x02DC, 0x99 => 0x2122, 0x9A => 0x0161, 0x9B => 0x203A, 0x9C => 0x0153, 0x9E => 0x017E, 0x9F => 0x0178];

    private string $src;
    private int $pos = 0;
    private int $len;

    // Tokenizer raw-text state, set by the tree builder.
    private ?string $rawTag = null;
    private string $rawMode = '';

    private HtmlNode $root;
    /** @var list<HtmlNode> */
    private array $stack = [];
    /** @var list<array{id: int, node: ?HtmlNode, token: ?array, marker: bool}> active formatting elements, oldest first */
    private array $afe = [];
    private ?int $bookmark = null; // id of an $afe entry, for the adoption agency
    private int $afeSeq = 0;
    private ?HtmlNode $formElement = null;
    private string $mode = 'template';
    private string $originalMode = 'body';
    private bool $skipNextNewLine = false;
    private ?array $currentToken = null;

    private function __construct(string $html)
    {
        $this->src = $html;
        $this->len = strlen($html);
        $this->root = new HtmlNode(HtmlNode::ELEMENT, 'html');
        $this->stack = [$this->root];
    }

    // Parses a fragment; returns a container node whose children are the top-level nodes.
    public static function parseFragment(string $html): HtmlNode
    {
        $p = new self($html);
        while (($token = $p->nextToken())['type'] !== 'eof') {
            $p->process($token);
        }
        return $p->root;
    }

    // ── Tree construction ──────────────────────────────────────────────────

    private function process(array $t): void
    {
        $this->currentToken = $t;
        switch ($t['type']) {
            case 'start':
                $this->skipNextNewLine = false;
                $this->inForeignNode() ? $this->startTagInForeign($t) : $this->startTagOutsideForeign($t);
                break;
            case 'end':
                $this->skipNextNewLine = false;
                $this->currentNotInHtml() ? $this->endTagInForeign($t) : $this->endTagOutsideForeign($t);
                break;
            case 'chars':
                $value = $t['value'];
                if ($this->skipNextNewLine) {
                    $this->skipNextNewLine = false;
                    if (str_starts_with($value, "\n")) $value = substr($value, 1);
                    if ($value === '') return;
                }
                if ($this->inForeignNode() || $this->mode === 'text') {
                    $this->insertCharacters($value);
                } else {
                    $this->reconstructFormatting();
                    $this->insertCharacters($value);
                }
                break;
            case 'comment':
                $this->skipNextNewLine = false;
                $this->appendChild($this->current(), new HtmlNode(HtmlNode::COMMENT, '', HtmlNode::NS_HTML, $t['value']));
                break;
            // doctype: ignored in fragments
        }
    }

    private function startTagOutsideForeign(array $t): void
    {
        if ($this->mode === 'template') {
            if (in_array($t['name'], ['base', 'basefont', 'bgsound', 'link', 'meta', 'noframes', 'script', 'style', 'template', 'title'], true)) {
                $this->startTagInHead($t);
                return;
            }
            if (in_array($t['name'], ['caption', 'colgroup', 'tbody', 'tfoot', 'thead', 'col', 'tr', 'td', 'th'], true)) {
                return; // table modes are not supported (not used by the site)
            }
            $this->mode = 'body';
        }
        $this->startTagInBody($t);
    }

    private function endTagOutsideForeign(array $t): void
    {
        if ($this->mode === 'template') return; // only </template> matters here, and the site has none
        if ($this->mode === 'text') {
            $this->pop();
            $this->mode = $this->originalMode;
            return;
        }
        $this->endTagInBody($t);
    }

    private function startTagInHead(array $t): void
    {
        $name = $t['name'];
        if (in_array($name, self::VOID_IN_HEAD, true)) {
            $this->appendElement($t, HtmlNode::NS_HTML);
        } elseif ($name === 'title') {
            $this->switchToText($t, 'rcdata');
        } elseif (in_array($name, ['noscript', 'noframes', 'style'], true)) {
            $this->switchToText($t, 'rawtext');
        } elseif ($name === 'script') {
            $this->switchToText($t, 'rawtext');
        } elseif ($name === 'template') {
            $this->insertElement($t, HtmlNode::NS_HTML);
            $this->afe[] = ['id' => ++$this->afeSeq, 'node' => null, 'token' => null, 'marker' => true];
        }
        // head: ignored
    }

    private function switchToText(array $t, string $rawMode): void
    {
        $this->insertElement($t, HtmlNode::NS_HTML);
        $this->rawTag = $t['name'];
        $this->rawMode = $rawMode;
        $this->originalMode = $this->mode;
        $this->mode = 'text';
    }

    private function startTagInBody(array $t): void
    {
        $name = $t['name'];

        if (in_array($name, self::FORMATTING, true)) {
            $this->reconstructFormatting();
            $this->insertElement($t, HtmlNode::NS_HTML);
            $this->pushFormatting($this->current(), $t);
        } elseif ($name === 'a') {
            $entry = $this->formattingEntryInScope('a');
            if ($entry !== null) {
                $element = $this->afe[$entry]['node'];
                $this->adoptionAgency($t);
                $this->remove($element);
                $this->removeFormattingNode($element);
            }
            $this->reconstructFormatting();
            $this->insertElement($t, HtmlNode::NS_HTML);
            $this->pushFormatting($this->current(), $t);
        } elseif (in_array($name, self::HEADINGS, true)) {
            if ($this->hasInScope('p', ['button'])) $this->closeP();
            if (in_array($this->current()->tag, self::HEADINGS, true) && $this->current()->ns === HtmlNode::NS_HTML) $this->pop();
            $this->insertElement($t, HtmlNode::NS_HTML);
        } elseif (in_array($name, self::ADDRESS_GROUP, true)) {
            if ($this->hasInScope('p', ['button'])) $this->closeP();
            $this->insertElement($t, HtmlNode::NS_HTML);
        } elseif (in_array($name, ['li', 'dd', 'dt'], true)) {
            for ($i = count($this->stack) - 1; $i >= 0; $i--) {
                $el = $this->stack[$i];
                if (($name === 'li' && $el->tag === 'li') || ($name !== 'li' && in_array($el->tag, ['dd', 'dt'], true))) {
                    $this->generateImpliedEndTags($el->tag, true);
                    $this->popUntilTag($el->tag);
                    break;
                }
                if (!in_array($el->tag, ['address', 'div', 'p'], true) && $this->isSpecial($el)) break;
            }
            if ($this->hasInScope('p', ['button'])) $this->closeP();
            $this->insertElement($t, HtmlNode::NS_HTML);
        } elseif (in_array($name, self::AREA_GROUP, true) || $name === 'image') {
            if ($name === 'image') $t['name'] = 'img';
            $this->reconstructFormatting();
            $this->appendElement($t, HtmlNode::NS_HTML);
        } elseif ($name === 'hr') {
            if ($this->hasInScope('p', ['button'])) $this->closeP();
            $this->appendElement($t, HtmlNode::NS_HTML);
        } elseif ($name === 'rb' || $name === 'rtc') {
            if ($this->hasInScope('ruby')) $this->generateImpliedEndTags();
            $this->insertElement($t, HtmlNode::NS_HTML);
        } elseif ($name === 'rt' || $name === 'rp') {
            if ($this->hasInScope('ruby')) $this->generateImpliedEndTags('rtc', true);
            $this->insertElement($t, HtmlNode::NS_HTML);
        } elseif ($name === 'pre' || $name === 'listing') {
            if ($this->hasInScope('p', ['button'])) $this->closeP();
            $this->insertElement($t, HtmlNode::NS_HTML);
            $this->skipNextNewLine = true;
        } elseif ($name === 'xmp') {
            if ($this->hasInScope('p', ['button'])) $this->closeP();
            $this->reconstructFormatting();
            $this->switchToText($t, 'rawtext');
        } elseif ($name === 'svg' || $name === 'math') {
            $this->reconstructFormatting();
            $ns = $name === 'svg' ? HtmlNode::NS_SVG : HtmlNode::NS_MATHML;
            $t['selfClosing'] ? $this->appendElement($t, $ns) : $this->insertElement($t, $ns);
        } elseif ($name === 'html' || $name === 'body' || $name === 'frameset') {
            // ignored in fragments
        } elseif (in_array($name, self::HEAD_GROUP, true)) {
            $this->startTagInHead($t);
        } elseif ($name === 'form') {
            if ($this->formElement === null) {
                if ($this->hasInScope('p', ['button'])) $this->closeP();
                $this->insertElement($t, HtmlNode::NS_HTML);
                $this->formElement = $this->current();
            }
        } elseif ($name === 'nobr') {
            $this->reconstructFormatting();
            if ($this->hasInScope('nobr')) {
                $this->adoptionAgency($t);
                $this->reconstructFormatting();
            }
            $this->insertElement($t, HtmlNode::NS_HTML);
            $this->pushFormatting($this->current(), $t);
        } elseif ($name === 'table') {
            if ($this->hasInScope('p', ['button'])) $this->closeP();
            $this->insertElement($t, HtmlNode::NS_HTML);
        } elseif ($name === 'input') {
            $this->reconstructFormatting();
            $this->appendElement($t, HtmlNode::NS_HTML);
        } elseif (in_array($name, ['param', 'track', 'source'], true)) {
            $this->appendElement($t, HtmlNode::NS_HTML);
        } elseif ($name === 'button') {
            if ($this->hasInScope('button')) {
                $this->generateImpliedEndTags();
                $this->popUntilTag('button');
            }
            $this->reconstructFormatting();
            $this->insertElement($t, HtmlNode::NS_HTML);
        } elseif (in_array($name, ['applet', 'object', 'marquee'], true)) {
            $this->reconstructFormatting();
            $this->insertElement($t, HtmlNode::NS_HTML);
            $this->afe[] = ['id' => ++$this->afeSeq, 'node' => null, 'token' => null, 'marker' => true];
        } elseif ($name === 'iframe' || $name === 'noembed' || $name === 'noframes' || $name === 'noscript') {
            $this->switchToText($t, 'rawtext');
        } elseif ($name === 'select') {
            $this->reconstructFormatting();
            $this->insertElement($t, HtmlNode::NS_HTML);
        } elseif ($name === 'option' || $name === 'optgroup') {
            if ($this->current()->is('option')) $this->pop();
            $this->reconstructFormatting();
            $this->insertElement($t, HtmlNode::NS_HTML);
        } elseif ($name === 'textarea') {
            $this->insertElement($t, HtmlNode::NS_HTML);
            $this->skipNextNewLine = true;
            $this->rawTag = 'textarea';
            $this->rawMode = 'rcdata';
            $this->originalMode = $this->mode;
            $this->mode = 'text';
        } elseif ($name === 'plaintext') {
            if ($this->hasInScope('p', ['button'])) $this->closeP();
            $this->insertElement($t, HtmlNode::NS_HTML);
            $this->rawTag = 'plaintext';
            $this->rawMode = 'plaintext';
        } elseif (in_array($name, self::IGNORED_IN_BODY, true)) {
            // ignored
        } else {
            $this->reconstructFormatting();
            $this->insertElement($t, HtmlNode::NS_HTML);
        }
    }

    private function endTagInBody(array $t): void
    {
        $name = $t['name'];

        if (in_array($name, self::AA_END_TAGS, true)) {
            $this->adoptionAgency($t);
        } elseif ($name === 'p') {
            if (!$this->hasInScope('p', ['button'])) $this->insertFakeElement('p');
            $this->closeP();
        } elseif (in_array($name, self::ADDRESS_END_GROUP, true)) {
            if ($this->hasInScope($name)) {
                $this->generateImpliedEndTags();
                $this->popUntilTag($name);
            }
        } elseif ($name === 'li') {
            if ($this->hasInScope('li', ['ol', 'ul'])) {
                $this->generateImpliedEndTags('li', true);
                $this->popUntilTag('li');
            }
        } elseif ($name === 'dd' || $name === 'dt') {
            if ($this->hasInScope($name)) {
                $this->generateImpliedEndTags($name, true);
                $this->popUntilTag($name);
            }
        } elseif (in_array($name, self::HEADINGS, true)) {
            if ($this->hasHeadingInScope()) {
                $this->generateImpliedEndTags();
                for ($i = count($this->stack) - 1; $i >= 0; $i--) {
                    if ($this->stack[$i]->ns === HtmlNode::NS_HTML && in_array($this->stack[$i]->tag, self::HEADINGS, true)) break;
                }
                $this->shortenToLength(max($i, 0));
            }
        } elseif ($name === 'br') {
            $this->reconstructFormatting();
            $this->insertFakeElement('br');
            $this->pop();
        } elseif ($name === 'body' || $name === 'html') {
            // the fragment has no <body> element in scope: ignored
        } elseif ($name === 'form') {
            $form = $this->formElement;
            $this->formElement = null;
            if ($form !== null && $this->hasInScope('form')) {
                $this->generateImpliedEndTags();
                $this->remove($form);
            }
        } elseif (in_array($name, ['applet', 'object', 'marquee'], true)) {
            if ($this->hasInScope($name)) {
                $this->generateImpliedEndTags();
                $this->popUntilTag($name);
                $this->clearFormattingToLastMarker();
            }
        } elseif ($name === 'template') {
            // not used by the site
        } else {
            $this->genericEndTag($t);
        }
    }

    private function genericEndTag(array $t): void
    {
        for ($i = count($this->stack) - 1; $i > 0; $i--) {
            $el = $this->stack[$i];
            if ($el->tag === $t['name']) {
                $this->generateImpliedEndTags($t['name'], true);
                if (count($this->stack) > $i) $this->shortenToLength($i);
                return;
            }
            if ($this->isSpecial($el)) return;
        }
    }

    private function startTagInForeign(array $t): void
    {
        $exits = in_array($t['name'], self::EXITS_FOREIGN, true)
            || ($t['name'] === 'font' && (isset($t['attrs']['color']) || isset($t['attrs']['size']) || isset($t['attrs']['face'])));
        if ($exits) {
            $this->popUntilHtmlOrIntegrationPoint();
            $this->startTagOutsideForeign($t);
            return;
        }
        $ns = $this->current()->ns;
        $t['selfClosing'] ? $this->appendElement($t, $ns) : $this->insertElement($t, $ns);
    }

    private function endTagInForeign(array $t): void
    {
        if ($t['name'] === 'p' || $t['name'] === 'br') {
            $this->popUntilHtmlOrIntegrationPoint();
            $this->endTagOutsideForeign($t);
            return;
        }
        for ($i = count($this->stack) - 1; $i > 0; $i--) {
            $el = $this->stack[$i];
            if ($el->ns === HtmlNode::NS_HTML) {
                $this->endTagOutsideForeign($t);
                return;
            }
            if ($el->tag === $t['name']) {
                $this->shortenToLength($i);
                return;
            }
        }
    }

    private function popUntilHtmlOrIntegrationPoint(): void
    {
        while ($this->current()->ns !== HtmlNode::NS_HTML && !$this->isIntegrationPoint($this->current())) {
            $this->pop();
        }
    }

    // ── Adoption agency algorithm (misnested formatting tags) ──────────────

    private function adoptionAgency(array $t): void
    {
        for ($outer = 0; $outer < 8; $outer++) {
            $feIdx = $this->formattingEntryInScope($t['name']);
            if ($feIdx === null) {
                $this->genericEndTag($t);
                return;
            }
            $fe = $this->afe[$feIdx]['node'];
            if (!in_array($fe, $this->stack, true)) {
                array_splice($this->afe, $feIdx, 1);
                return;
            }
            if (!$this->hasInScope($t['name'])) return;

            // Furthest block: the special element closest to the top above the formatting element.
            $furthest = null;
            for ($i = count($this->stack) - 1; $i >= 0; $i--) {
                $el = $this->stack[$i];
                if ($el === $fe) break;
                if ($this->isSpecial($el)) $furthest = $el;
            }
            if ($furthest === null) {
                $this->shortenToLength(max($i, 0));
                $this->removeFormattingNode($fe);
                return;
            }

            $this->bookmark = $this->afe[$feIdx]['id'];
            $lastElement = $furthest;
            $next = $this->commonAncestor($furthest);
            for ($inner = 0, $element = $next; $element !== $fe; $inner++, $element = $next) {
                $next = $this->commonAncestor($element);
                $entryIdx = $this->formattingIndexOf($element);
                $overflow = $entryIdx !== null && $inner >= 3;
                if ($entryIdx === null || $overflow) {
                    if ($overflow) array_splice($this->afe, $entryIdx, 1);
                    $this->remove($element);
                } else {
                    $entry = $this->afe[$entryIdx];
                    $newEl = $this->createElement($entry['token'], $element->ns, false);
                    $this->stack[array_search($element, $this->stack, true)] = $newEl;
                    $this->afe[$entryIdx]['node'] = $newEl;
                    $element = $newEl;
                    if ($lastElement === $furthest) $this->bookmark = $entry['id'];
                    $this->detach($lastElement);
                    $this->appendChild($element, $lastElement);
                    $lastElement = $element;
                }
            }

            $common = $this->commonAncestor($fe);
            $this->detach($lastElement);
            if ($common) $this->appendChild($common, $lastElement);

            $feIdx = $this->formattingIndexOf($fe);
            $token = $this->afe[$feIdx]['token'];
            $newEl = $this->createElement($token, $fe->ns, false);
            foreach ($furthest->children as $child) $this->appendChild($newEl, $child, false);
            $furthest->children = [];
            $this->appendChild($furthest, $newEl);

            // Insert the new entry after the bookmark, then drop the old one.
            $bookmarkIdx = null;
            foreach ($this->afe as $k => $e) if ($e['id'] === $this->bookmark) $bookmarkIdx = $k;
            $insertAt = $bookmarkIdx !== null ? $bookmarkIdx + 1 : count($this->afe);
            array_splice($this->afe, $insertAt, 0, [['id' => ++$this->afeSeq, 'node' => $newEl, 'token' => $token, 'marker' => false]]);
            $this->removeFormattingNode($fe);

            $this->remove($fe);
            $idx = array_search($furthest, $this->stack, true);
            array_splice($this->stack, $idx + 1, 0, [$newEl]);
        }
    }

    // ── Active formatting elements ─────────────────────────────────────────

    private function pushFormatting(HtmlNode $node, array $token): void
    {
        // Noah's Ark: at most three identical entries after the last marker.
        $same = [];
        for ($i = count($this->afe) - 1; $i >= 0 && !$this->afe[$i]['marker']; $i--) {
            $e = $this->afe[$i]['node'];
            if ($e->tag === $node->tag && $e->ns === $node->ns && $e->attrs == $node->attrs) $same[] = $i;
        }
        if (count($same) >= 3) array_splice($this->afe, end($same), 1);
        $this->afe[] = ['id' => ++$this->afeSeq, 'node' => $node, 'token' => $token, 'marker' => false];
    }

    private function reconstructFormatting(): void
    {
        $n = count($this->afe);
        if ($n === 0) return;
        $end = -1;
        for ($i = $n - 1; $i >= 0; $i--) {
            if ($this->afe[$i]['marker'] || in_array($this->afe[$i]['node'], $this->stack, true)) {
                $end = $i;
                break;
            }
        }
        for ($i = $end + 1; $i < $n; $i++) {
            $entry = $this->afe[$i];
            $this->insertElement($entry['token'], $entry['node']->ns);
            $this->afe[$i]['node'] = $this->current();
        }
    }

    private function formattingEntryInScope(string $tag): ?int
    {
        for ($i = count($this->afe) - 1; $i >= 0; $i--) {
            if ($this->afe[$i]['marker']) return null;
            if ($this->afe[$i]['node']->tag === $tag) return $i;
        }
        return null;
    }

    private function formattingIndexOf(HtmlNode $node): ?int
    {
        foreach ($this->afe as $i => $e) {
            if (!$e['marker'] && $e['node'] === $node) return $i;
        }
        return null;
    }

    private function removeFormattingNode(HtmlNode $node): void
    {
        $i = $this->formattingIndexOf($node);
        if ($i !== null) array_splice($this->afe, $i, 1);
    }

    private function clearFormattingToLastMarker(): void
    {
        while ($this->afe) {
            $e = array_pop($this->afe);
            if ($e['marker']) break;
        }
    }

    // ── Stack helpers ──────────────────────────────────────────────────────

    private function current(): HtmlNode
    {
        return $this->stack[count($this->stack) - 1];
    }

    private function currentNotInHtml(): bool
    {
        return $this->current()->ns !== HtmlNode::NS_HTML;
    }

    private function inForeignNode(): bool
    {
        $c = $this->current();
        return $c->ns !== HtmlNode::NS_HTML && !$this->isIntegrationPoint($c);
    }

    private function isIntegrationPoint(HtmlNode $n): bool
    {
        if ($n->ns === HtmlNode::NS_SVG) return in_array($n->tag, ['foreignobject', 'desc', 'title'], true);
        if ($n->ns === HtmlNode::NS_MATHML) {
            if (in_array($n->tag, ['mi', 'mo', 'mn', 'ms', 'mtext'], true)) return true;
            if ($n->tag === 'annotation-xml') {
                $enc = strtolower($n->attrs['encoding'] ?? '');
                return $enc === 'text/html' || $enc === 'application/xhtml+xml';
            }
        }
        return false;
    }

    private function isSpecial(HtmlNode $n): bool
    {
        return match ($n->ns) {
            HtmlNode::NS_HTML => in_array($n->tag, self::SPECIAL_HTML, true),
            HtmlNode::NS_MATHML => in_array($n->tag, self::SCOPING_MATHML, true),
            HtmlNode::NS_SVG => in_array($n->tag, self::SCOPING_SVG, true),
        };
    }

    /** @param list<string> $extra extra scoping tags (button scope: ['button'], list item scope: ['ol', 'ul']) */
    private function hasInScope(string $tag, array $extra = []): bool
    {
        for ($i = count($this->stack) - 1; $i >= 0; $i--) {
            $n = $this->stack[$i];
            if ($n->ns === HtmlNode::NS_HTML) {
                if ($n->tag === $tag) return true;
                if (in_array($n->tag, self::SCOPING, true) || in_array($n->tag, $extra, true)) return false;
            } elseif ($n->ns === HtmlNode::NS_SVG && in_array($n->tag, self::SCOPING_SVG, true)) {
                return false;
            } elseif ($n->ns === HtmlNode::NS_MATHML && in_array($n->tag, self::SCOPING_MATHML, true)) {
                return false;
            }
        }
        return true;
    }

    private function hasHeadingInScope(): bool
    {
        for ($i = count($this->stack) - 1; $i >= 0; $i--) {
            $n = $this->stack[$i];
            if ($n->ns === HtmlNode::NS_HTML) {
                if (in_array($n->tag, self::HEADINGS, true)) return true;
                if (in_array($n->tag, self::SCOPING, true)) return false;
            } elseif ($n->ns === HtmlNode::NS_SVG && in_array($n->tag, self::SCOPING_SVG, true)) {
                return false;
            } elseif ($n->ns === HtmlNode::NS_MATHML && in_array($n->tag, self::SCOPING_MATHML, true)) {
                return false;
            }
        }
        return true;
    }

    private function generateImpliedEndTags(?string $except = null, bool $thorough = false): void
    {
        $set = $thorough ? self::IMPLIED_END_THOROUGH : self::IMPLIED_END;
        while (count($this->stack) > 0) {
            $tag = $this->current()->tag;
            if ($tag === $except || !in_array($tag, $set, true)) break;
            $this->pop();
        }
    }

    private function closeP(): void
    {
        $this->generateImpliedEndTags('p', true);
        $this->popUntilTag('p');
    }

    private function popUntilTag(string $tag): void
    {
        $idx = -1;
        for ($i = count($this->stack) - 1; $i >= 0; $i--) {
            if ($this->stack[$i]->tag === $tag && ($i === 0 || $this->stack[$i]->ns === HtmlNode::NS_HTML)) {
                $idx = $i;
                break;
            }
        }
        $this->shortenToLength(max($idx, 1));
    }

    private function shortenToLength(int $length): void
    {
        $length = max($length, 1); // never pop the fragment root
        while (count($this->stack) > $length) $this->pop();
    }

    private function pop(): void
    {
        $node = array_pop($this->stack);
        $this->setEndLocation($node);
    }

    private function remove(HtmlNode $node): void
    {
        $idx = array_search($node, $this->stack, true);
        if ($idx === false) return;
        if ($idx === count($this->stack) - 1) {
            $this->pop();
            return;
        }
        array_splice($this->stack, $idx, 1);
        $this->setEndLocation($node);
    }

    // parse5: an element popped while an end tag of the same name is being processed gets that
    // end tag as its location; any other way of closing leaves it without one.
    private function setEndLocation(HtmlNode $node): void
    {
        $t = $this->currentToken;
        if ($node->startTag !== null && $t !== null && $t['type'] === 'end' && $node->tag === $t['name']) {
            $node->endTag = $t['loc'];
        }
    }

    private function commonAncestor(HtmlNode $node): ?HtmlNode
    {
        $idx = array_search($node, $this->stack, true);
        return $idx !== false && $idx > 0 ? $this->stack[$idx - 1] : null;
    }

    private function createElement(array $t, string $ns, bool $withLocation): HtmlNode
    {
        $node = new HtmlNode(HtmlNode::ELEMENT, $t['name'], $ns);
        foreach ($t['attrs'] as $name => [$value, $start, $end]) {
            $node->attrs[$name] = $value;
            if ($withLocation) $node->attrLocs[$name] = [$start, $end];
        }
        if ($withLocation) $node->startTag = $t['loc'];
        return $node;
    }

    private function insertElement(array $t, string $ns): void
    {
        $node = $this->createElement($t, $ns, true);
        $this->appendChild($this->current(), $node);
        $this->stack[] = $node;
    }

    private function appendElement(array $t, string $ns): void
    {
        $this->appendChild($this->current(), $this->createElement($t, $ns, true));
    }

    private function insertFakeElement(string $tag): void
    {
        $node = new HtmlNode(HtmlNode::ELEMENT, $tag);
        $this->appendChild($this->current(), $node);
        $this->stack[] = $node;
    }

    private function insertCharacters(string $text): void
    {
        $parent = $this->current();
        $last = $parent->children ? $parent->children[count($parent->children) - 1] : null;
        if ($last !== null && $last->type === HtmlNode::TEXT) {
            $last->value .= $text;
        } else {
            $this->appendChild($parent, new HtmlNode(HtmlNode::TEXT, '', HtmlNode::NS_HTML, $text));
        }
    }

    private function appendChild(HtmlNode $parent, HtmlNode $child, bool $detachFirst = true): void
    {
        if ($detachFirst && $child->parent !== null) $this->detach($child);
        $child->parent = $parent;
        $parent->children[] = $child;
    }

    private function detach(HtmlNode $node): void
    {
        if ($node->parent === null) return;
        $siblings = &$node->parent->children;
        $i = array_search($node, $siblings, true);
        if ($i !== false) array_splice($siblings, $i, 1);
        $node->parent = null;
    }

    // ── Tokenizer ──────────────────────────────────────────────────────────

    /** @return array<string, mixed> */
    private function nextToken(): array
    {
        while (true) {
            if ($this->pos >= $this->len) return ['type' => 'eof'];

            if ($this->rawTag !== null) {
                $token = $this->rawTextToken();
                if ($token !== null) return $token;
                // at the closing tag: fall through and tokenize it normally
            }

            $s = $this->src;
            $p = $this->pos;
            if ($s[$p] !== '<') {
                $next = strpos($s, '<', $p);
                $end = $next === false ? $this->len : $next;
                $this->pos = $end;
                return ['type' => 'chars', 'value' => self::decode(substr($s, $p, $end - $p), false)];
            }

            $c1 = $s[$p + 1] ?? '';
            if (ctype_alpha($c1)) {
                $token = $this->tagToken($p, $p + 1, false);
                if ($token === null) return ['type' => 'eof'];
                return $token;
            }
            if ($c1 === '/') {
                $c2 = $s[$p + 2] ?? '';
                if (ctype_alpha($c2)) {
                    $token = $this->tagToken($p, $p + 2, true);
                    if ($token === null) return ['type' => 'eof'];
                    if ($this->rawTag !== null && $token['name'] === $this->rawTag) {
                        $this->rawTag = null;
                    }
                    return $token;
                }
                if ($c2 === '>') { // "</>" is ignored
                    $this->pos = $p + 3;
                    continue;
                }
                if ($c2 === '') {
                    $this->pos = $this->len;
                    return ['type' => 'chars', 'value' => '</'];
                }
                return $this->bogusComment($p + 2);
            }
            if ($c1 === '!') {
                if (substr($s, $p + 2, 2) === '--') return $this->comment($p + 4);
                if (strcasecmp(substr($s, $p + 2, 7), 'DOCTYPE') === 0) {
                    $end = strpos($s, '>', $p);
                    $this->pos = $end === false ? $this->len : $end + 1;
                    return ['type' => 'doctype'];
                }
                if (substr($s, $p + 2, 7) === '[CDATA[' && $this->inForeignNode()) {
                    $end = strpos($s, ']]>', $p + 9);
                    $text = substr($s, $p + 9, ($end === false ? $this->len : $end) - $p - 9);
                    $this->pos = $end === false ? $this->len : $end + 3;
                    return ['type' => 'chars', 'value' => self::normalizeNewlines($text)];
                }
                return $this->bogusComment($p + 2);
            }
            if ($c1 === '?') return $this->bogusComment($p + 1);

            $this->pos = $p + 1;
            return ['type' => 'chars', 'value' => '<'];
        }
    }

    // Text inside script / style / title / textarea / …, up to the matching end tag.
    private function rawTextToken(): ?array
    {
        $s = $this->src;
        $p = $this->pos;
        if ($this->rawMode === 'plaintext') {
            $this->pos = $this->len;
            return ['type' => 'chars', 'value' => self::normalizeNewlines(substr($s, $p))];
        }
        $needle = '</' . $this->rawTag;
        $n = strlen($needle);
        $search = $p;
        $end = $this->len;
        while (($i = stripos($s, $needle, $search)) !== false) {
            $after = $s[$i + $n] ?? '';
            if ($after === '' || strpbrk($after, "\t\n\f\r />") !== false) {
                $end = $i;
                break;
            }
            $search = $i + 1;
        }
        if ($end === $p) return null;
        $this->pos = $end;
        $text = substr($s, $p, $end - $p);
        if ($end === $this->len) $this->rawTag = null;
        return ['type' => 'chars', 'value' => $this->rawMode === 'rcdata' ? self::decode($text, false) : self::normalizeNewlines($text)];
    }

    private function comment(int $from): array
    {
        $s = $this->src;
        // "<!-->" and "<!--->" are empty comments
        if (($s[$from] ?? '') === '>') {
            $this->pos = $from + 1;
            return ['type' => 'comment', 'value' => ''];
        }
        if (substr($s, $from, 2) === '->') {
            $this->pos = $from + 2;
            return ['type' => 'comment', 'value' => ''];
        }
        $end = strpos($s, '-->', $from);
        $bang = strpos($s, '--!>', $from);
        if ($bang !== false && ($end === false || $bang < $end)) {
            $this->pos = $bang + 4;
            return ['type' => 'comment', 'value' => substr($s, $from, $bang - $from)];
        }
        if ($end === false) {
            $this->pos = $this->len;
            return ['type' => 'comment', 'value' => substr($s, $from)];
        }
        $this->pos = $end + 3;
        return ['type' => 'comment', 'value' => substr($s, $from, $end - $from)];
    }

    private function bogusComment(int $from): array
    {
        $end = strpos($this->src, '>', $from);
        $this->pos = $end === false ? $this->len : $end + 1;
        return ['type' => 'comment', 'value' => substr($this->src, $from, ($end === false ? $this->len : $end) - $from)];
    }

    // Parses "<name attr=…>" or "</name …>" starting at $start ('<'); $i is the first name byte.
    // Returns null when the input ends inside the tag (the tag is dropped, like a browser).
    private function tagToken(int $start, int $i, bool $isEnd): ?array
    {
        $s = $this->src;
        $len = $this->len;
        $nameStart = $i;
        while ($i < $len && strpbrk($s[$i], "\t\n\f\r />") === false) $i++;
        $name = strtolower(substr($s, $nameStart, $i - $nameStart));

        $attrs = [];
        $selfClosing = false;
        while (true) {
            while ($i < $len && strpbrk($s[$i], "\t\n\f\r ") !== false) $i++;
            if ($i >= $len) {
                $this->pos = $len;
                return null;
            }
            $ch = $s[$i];
            if ($ch === '>') {
                $i++;
                break;
            }
            if ($ch === '/') {
                if (($s[$i + 1] ?? '') === '>') {
                    $selfClosing = true;
                    $i += 2;
                    break;
                }
                $i++;
                continue;
            }

            // attribute name (a leading "=" belongs to the name)
            $aStart = $i;
            if ($ch === '=') $i++;
            while ($i < $len && strpbrk($s[$i], "\t\n\f\r />=") === false) $i++;
            $aName = strtolower(substr($s, $aStart, $i - $aStart));
            $aEnd = $i;
            $value = '';

            $j = $i;
            while ($j < $len && strpbrk($s[$j], "\t\n\f\r ") !== false) $j++;
            if (($s[$j] ?? '') === '=') {
                $j++;
                while ($j < $len && strpbrk($s[$j], "\t\n\f\r ") !== false) $j++;
                $q = $s[$j] ?? '';
                if ($q === '"' || $q === "'") {
                    $close = strpos($s, $q, $j + 1);
                    if ($close === false) {
                        $this->pos = $len;
                        return null;
                    }
                    $value = self::decode(substr($s, $j + 1, $close - $j - 1), true);
                    $i = $close + 1;
                } elseif ($q === '>') {
                    $i = $j;
                } else {
                    $vStart = $j;
                    while ($j < $len && strpbrk($s[$j], "\t\n\f\r >") === false) $j++;
                    $value = self::decode(substr($s, $vStart, $j - $vStart), true);
                    $i = $j;
                }
                $aEnd = $i;
            }

            if (!$isEnd && !array_key_exists($aName, $attrs)) $attrs[$aName] = [$value, $aStart, $aEnd];
        }

        $this->pos = $i;
        if ($isEnd) return ['type' => 'end', 'name' => $name, 'loc' => [$start, $i]];
        return ['type' => 'start', 'name' => $name, 'attrs' => $attrs, 'selfClosing' => $selfClosing, 'loc' => [$start, $i]];
    }

    // ── Character references ───────────────────────────────────────────────

    public static function normalizeNewlines(string $s): string
    {
        return str_contains($s, "\r") ? str_replace(["\r\n", "\r"], "\n", $s) : $s;
    }

    // Decodes character references the way the HTML tokenizer does (text or attribute value).
    public static function decode(string $raw, bool $inAttribute): string
    {
        $raw = self::normalizeNewlines($raw);
        if (!str_contains($raw, '&')) return $raw;

        return preg_replace_callback(
            '/&(?:#([0-9]+);?|#[xX]([0-9a-fA-F]+);?|([A-Za-z][A-Za-z0-9]*)(;?))/',
            static function (array $m) use ($raw, $inAttribute): string {
                if (($m[1] ?? '') !== '') return self::codePoint((int) min((int) $m[1], 0x110000));
                if (($m[2] ?? '') !== '') return self::codePoint(strlen(ltrim($m[2], '0')) > 6 ? 0x110000 : hexdec($m[2]));

                $name = $m[3];
                $semi = $m[4] ?? '';
                if ($semi === ';') {
                    $decoded = html_entity_decode("&$name;", ENT_QUOTES | ENT_HTML5 | ENT_SUBSTITUTE, 'UTF-8');
                    if ($decoded !== "&$name;") return $decoded;
                }
                // Longest legacy reference that is a prefix of the name (decoded without ";").
                for ($n = strlen($name); $n >= 2; $n--) {
                    $prefix = substr($name, 0, $n);
                    if (!in_array($prefix, self::LEGACY_ENTITIES, true)) continue;
                    $rest = substr($name, $n) . $semi;
                    $nextChar = $rest !== '' ? $rest[0] : '';
                    if ($inAttribute && ($nextChar === '=' || ctype_alnum($nextChar))) return $m[0];
                    return html_entity_decode("&$prefix;", ENT_QUOTES | ENT_HTML5, 'UTF-8') . $rest;
                }
                return $m[0];
            },
            $raw,
        );
    }

    private static function codePoint(int $cp): string
    {
        if ($cp === 0 || $cp > 0x10FFFF || ($cp >= 0xD800 && $cp <= 0xDFFF)) $cp = 0xFFFD;
        $cp = self::C1_REPLACEMENTS[$cp] ?? $cp;
        return mb_chr($cp, 'UTF-8');
    }
}
