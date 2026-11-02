<?php
// Content field types for [data-cms] elements (see Providers/HtmlContent.php).

declare(strict_types=1);

namespace Miam\Constants;

final class FieldTypes
{
    public const TEXT = 'text';
    public const RICHTEXT = 'richtext';
    public const IMAGE = 'image';
    public const BGIMAGE = 'bgimage';

    // Defaults when an element has no data-cms-max.
    public const TEXT_MAX = 2000;
    public const RICHTEXT_MAX = 20000;
    public const ALT_MAX = 300;
    public const URL_MAX = 500;

    // Images must live in the site's assets folder, its uploads folder (new-images) or be an
    // https URL. No quotes, brackets, backslashes or whitespace, so a value can never break out
    // of an attribute or CSS url().
    public const IMAGE_URL = '/^(\/frontend\/assets\/|\/frontend\/new-images\/|https:\/\/)[^\s"\'()<>\\\\]+$/i';
}
