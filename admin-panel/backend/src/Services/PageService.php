<?php
// The page registry (registry/pages.json): source of truth for the admin sidebar tree and for
// which site files each page is built from. Only files listed in it can be edited (allow-list).
//
// Tree shape (same as backend-node's pages.registry.js):
//   page:  { id, label, icon, page, previewUrl, category?, sections: [{ id, label, file }], subpages? }
//   group: { id, label, icon, isGroup: true, children: [...] }

declare(strict_types=1);

namespace Miam\Services;

use Miam\Constants\HttpStatus;
use Miam\Http\ApiError;

final class PageService
{
    private static ?array $tree = null;

    public static function tree(): array
    {
        if (self::$tree === null) {
            $json = (string) file_get_contents(BACKEND_ROOT . '/registry/pages.json');
            self::$tree = json_decode($json, true, 64, JSON_THROW_ON_ERROR);
        }
        return self::$tree;
    }

    // Returns a page (searching groups and nested sub-pages), or throws 404.
    public static function getPage(string $pageId): array
    {
        return self::find($pageId, self::tree()) ?? throw new ApiError(HttpStatus::NOT_FOUND, "Page '$pageId' not found in registry");
    }

    /** @return array{page: array, section: array}|null */
    public static function findSection(string $pageId, string $sectionId): ?array
    {
        $page = self::find($pageId, self::tree());
        if (!$page || empty($page['sections'])) return null;
        foreach ($page['sections'] as $section) {
            if ($section['id'] === $sectionId) return ['page' => $page, 'section' => $section];
        }
        return null;
    }

    private static function find(string $pageId, array $nodes): ?array
    {
        foreach ($nodes as $node) {
            if (($node['id'] ?? null) === $pageId) return $node;
            if (!empty($node['isGroup']) && !empty($node['children'])) {
                if ($found = self::find($pageId, $node['children'])) return $found;
            }
            if (!empty($node['subpages'])) {
                if ($found = self::find($pageId, $node['subpages'])) return $found;
            }
        }
        return null;
    }
}
