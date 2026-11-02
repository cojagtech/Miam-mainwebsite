<?php
// Checks submitted values against the [data-cms] fields actually present in the file
// (port of backend-node's contentFields.validator.js). The request shape is checked by
// ContentRules; this needs the file, so ContentService calls it after reading.

declare(strict_types=1);

namespace Miam\Validation;

use Miam\Constants\FieldTypes;
use Miam\Providers\HtmlContent;

final class ContentFields
{
    private const IMAGE_URL_MESSAGE = 'Must be a path under /frontend/assets/ or /frontend/new-images/, or an https:// URL, without spaces or quotes';

    /**
     * @param list<array> $fields from HtmlContent::extractFields
     * @param array<string, mixed> $updates values as decoded from JSON (objects as stdClass)
     * @return list<array{path: string, message: string}> empty when everything is valid
     */
    public static function validate(array $fields, array $updates): array
    {
        $byKey = [];
        foreach ($fields as $f) $byKey[$f['key']] = $f;
        $errors = [];
        $fail = static function (string $key, string $message, string $sub = '') use (&$errors): void {
            $errors[] = ['path' => "updates.$key$sub", 'message' => $message];
        };

        foreach ($updates as $key => $value) {
            $key = (string) $key;
            $field = $byKey[$key] ?? null;
            if (!$field) {
                $fail($key, "This field doesn't exist in the section (the file may have changed — reload)");
                continue;
            }

            switch ($field['type']) {
                case FieldTypes::TEXT:
                case FieldTypes::RICHTEXT:
                    $max = $field['maxLength'] ?? ($field['type'] === FieldTypes::TEXT ? FieldTypes::TEXT_MAX : FieldTypes::RICHTEXT_MAX);
                    if (!is_string($value)) $fail($key, 'Must be text');
                    elseif (HtmlContent::jsTrim($value) === '') $fail($key, "{$field['label']} can't be empty");
                    elseif (self::jsLength($value) > $max) $fail($key, "{$field['label']} can be at most $max characters");
                    break;

                case FieldTypes::IMAGE:
                    if (!$value instanceof \stdClass) {
                        $fail($key, 'Must be { src, alt }');
                        break;
                    }
                    $v = get_object_vars($value);
                    $extra = array_diff(array_keys($v), ['src', 'alt']);
                    if ($extra) $fail($key, 'Unknown properties: ' . implode(', ', $extra));
                    if (array_key_exists('src', $v) && (!is_string($v['src']) || self::jsLength($v['src']) > FieldTypes::URL_MAX || !preg_match(FieldTypes::IMAGE_URL, $v['src']))) {
                        $fail($key, self::IMAGE_URL_MESSAGE, '.src');
                    }
                    $alt = array_key_exists('alt', $v) ? $v['alt'] : $field['value']['alt'];
                    if (!is_string($alt) || HtmlContent::jsTrim($alt) === '') $fail($key, 'Describe the image (alt text) for screen readers', '.alt');
                    elseif (self::jsLength($alt) > FieldTypes::ALT_MAX) $fail($key, 'Alt text can be at most ' . FieldTypes::ALT_MAX . ' characters', '.alt');
                    break;

                case FieldTypes::BGIMAGE:
                    if (!is_string($value) || self::jsLength($value) > FieldTypes::URL_MAX || !preg_match(FieldTypes::IMAGE_URL, $value)) {
                        $fail($key, self::IMAGE_URL_MESSAGE);
                    }
                    break;

                default:
                    $fail($key, 'Unsupported field type');
            }
        }
        return $errors;
    }

    // String length as JavaScript counts it (UTF-16 code units), so limits match the Node version.
    private static function jsLength(string $s): int
    {
        return intdiv(strlen((string) mb_convert_encoding($s, 'UTF-16LE', 'UTF-8')), 2);
    }
}
