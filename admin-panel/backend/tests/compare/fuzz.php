<?php
// PHP side of fuzz.mjs: php fuzz.php <cases.json> <out.jsonl>

declare(strict_types=1);

require __DIR__ . '/../../src/bootstrap.php';

use Miam\Providers\HtmlContent;

$cases = json_decode(file_get_contents($argv[1]), true);
$out = fopen($argv[2], 'w');
foreach ($cases as $html) {
    ['fields' => $fields] = HtmlContent::extractFields($html);
    $single = [];
    foreach ($fields as $f) {
        $edit = match ($f['type']) {
            'text' => $f['value'] . ' Ed & <b>"q"</b>',
            'richtext' => $f['value'] . ' <strong class="x">New</strong> &amp; <a href="/x" target="_blank">l</a><script>x()</script><!--c--><em style="color:red">e</em><svg><path/></svg>',
            'image' => ['src' => '/frontend/assets/image/test-edit.jpg', 'alt' => 'Alt "q" & <x>'],
            'bgimage' => '/frontend/assets/image/test-bg.jpg',
        };
        $single[$f['key']] = hash('sha256', HtmlContent::patchFields($html, [$f['key'] => $edit]));
    }
    fwrite($out, json_encode(['fields' => $fields, 'single' => (object) $single], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE) . "\n");
}
fclose($out);
