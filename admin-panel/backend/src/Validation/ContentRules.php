<?php
// Request schemas for /pages and /content — same rules and messages as
// backend-node/src/validators/{pages,content}.validator.js.

declare(strict_types=1);

namespace Miam\Validation;

final class ContentRules
{
    private static function id(string $label): Schema
    {
        return Schema::string()->trim()->max(100)->pattern('/^[\w-]+$/')->required()->messages([
            'string.pattern.base' => "$label is invalid",
            'any.required' => "$label is required",
        ]);
    }

    // The checksum the editor loaded; a save or restore is refused (409) if the file changed since.
    private static function ifMatch(): Schema
    {
        return Schema::string()->hex()->length(64)->required()->messages([
            'any.required' => "The section's checksum (ifMatch) is required — reload and try again",
        ]);
    }

    private static function sectionParams(array $extra = []): Schema
    {
        return Schema::object(['pageId' => self::id('Page ID'), 'sectionId' => self::id('Section ID')] + $extra);
    }

    public static function getPage(): array
    {
        return ['params' => Schema::object([
            'pageId' => Schema::string()->trim()->max(100)->pattern('/^[\w-]+$/')->required()->messages(['string.pattern.base' => 'Page ID is invalid']),
        ])];
    }

    public static function getSection(): array
    {
        return ['params' => self::sectionParams()];
    }

    public static function updateSection(): array
    {
        return [
            'params' => self::sectionParams(),
            'body' => Schema::object([
                // Values are checked against the file's actual fields in ContentFields.
                'updates' => Schema::object()
                    ->patternKeys('/^[\w-]{1,100}$/', Schema::stringOrObject())
                    ->min(1)
                    ->max(200)
                    ->required()
                    ->messages(['object.min' => 'Nothing to save — no fields were changed']),
                'ifMatch' => self::ifMatch(),
            ]),
        ];
    }

    public static function history(): array
    {
        return ['params' => self::sectionParams()];
    }

    public static function restore(): array
    {
        return [
            'params' => self::sectionParams(['backupId' => Schema::string()->guid()->required()]),
            'body' => Schema::object(['ifMatch' => self::ifMatch()]),
        ];
    }
}
