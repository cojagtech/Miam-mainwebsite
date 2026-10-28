<?php

declare(strict_types=1);

namespace Miam\Controllers;

use Miam\Constants\HttpStatus;
use Miam\Constants\Messages;
use Miam\Http\Request;
use Miam\Http\Response;
use Miam\Services\ContentService;

final class ContentController
{
    private static function ctx(Request $req): array
    {
        return ['ip' => $req->ip, 'requestId' => $req->id];
    }

    public function getSection(Request $req): Response
    {
        $p = $req->valid['params'];
        return Response::api(HttpStatus::OK, ContentService::getSection($p['pageId'], $p['sectionId']));
    }

    public function updateSection(Request $req): Response
    {
        $p = $req->valid['params'];
        $b = $req->valid['body'];
        $result = ContentService::saveSection($p['pageId'], $p['sectionId'], $b['updates'], $b['ifMatch'], $req->admin, self::ctx($req));
        return Response::api(HttpStatus::OK, $result, $result['saved'] ? Messages::CONTENT_SAVED : Messages::CONTENT_UNCHANGED);
    }

    public function listHistory(Request $req): Response
    {
        $p = $req->valid['params'];
        return Response::api(HttpStatus::OK, ContentService::listHistory($p['pageId'], $p['sectionId']));
    }

    public function restoreVersion(Request $req): Response
    {
        $p = $req->valid['params'];
        $result = ContentService::restoreVersion($p['pageId'], $p['sectionId'], $p['backupId'], $req->valid['body']['ifMatch'], $req->admin, self::ctx($req));
        return Response::api(HttpStatus::OK, $result, Messages::CONTENT_RESTORED);
    }
}
