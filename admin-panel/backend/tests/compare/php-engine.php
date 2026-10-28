<?php
// Runs the PHP content engine over every registry file and writes the same JSON lines as
// node-engine.mjs, for compare.mjs. Usage: php php-engine.php <out.jsonl>

declare(strict_types=1);

require __DIR__ . '/../../src/bootstrap.php';

use Miam\Providers\HtmlContent;
use Miam\Providers\Sanitizer;

const TEXT_SUFFIX = ' Ed & <b>"q"</b>';
const RICH_SUFFIX = ' <strong class="x">New</strong> &amp; <a href="/x" target="_blank">l</a><script>x()</script><!--c--><em style="color:red">e</em><svg><path/></svg>';
const IMAGE_EDIT = ['src' => '/frontend/assets/image/test-edit.jpg', 'alt' => 'Alt "q" & <x>'];
const BG_EDIT = '/frontend/assets/image/test-bg.jpg';

function edit(array $f): mixed
{
    return match ($f['type']) {
        'text' => $f['value'] . TEXT_SUFFIX,
        'richtext' => $f['value'] . RICH_SUFFIX,
        'image' => IMAGE_EDIT,
        'bgimage' => BG_EDIT,
    };
}

$site = dirname(__DIR__, 4) . '/frontend';
$registry = json_decode(file_get_contents(__DIR__ . '/../../registry/pages.json'), true);
$files = [];
$walk = function (array $nodes) use (&$walk, &$files): void {
    foreach ($nodes as $n) {
        foreach ($n['sections'] ?? [] as $s) $files[$s['file']] = true;
        $walk($n['children'] ?? []);
        $walk($n['subpages'] ?? []);
    }
};
$walk($registry);
$files = array_keys($files);
sort($files, SORT_STRING);

$out = fopen($argv[1], 'w');
foreach ($files as $file) {
    $html = file_get_contents("$site/$file");
    ['fields' => $fields, 'etag' => $etag] = HtmlContent::extractFields($html);
    $all = $single = $unchanged = $sanitized = [];
    foreach ($fields as $f) {
        $e = edit($f);
        $all[$f['key']] = $e;
        $single[$f['key']] = hash('sha256', HtmlContent::patchFields($html, [$f['key'] => $e]));
        $unchanged[$f['key']] = HtmlContent::isUnchanged($f, $f['value']);
        if ($f['type'] === 'richtext') $sanitized[$f['key']] = Sanitizer::sanitizeRichText($f['value']);
    }
    fwrite($out, json_encode([
        'file' => $file,
        'etag' => $etag,
        'fields' => $fields,
        'single' => (object) $single,
        'all' => hash('sha256', HtmlContent::patchFields($html, $all)),
        'unchanged' => (object) $unchanged,
        'sanitized' => (object) $sanitized,
    ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . "\n");
}
fclose($out);
