<?php

declare(strict_types=1);

namespace Miam\Controllers;

use Miam\Constants\HttpStatus;
use Miam\Http\Request;
use Miam\Http\Response;
use Miam\Services\PageService;

final class PagesController
{
    // The entire navigation tree for the admin sidebar.
    public function getTree(Request $req): Response
    {
        return Response::api(HttpStatus::OK, PageService::tree());
    }

    // One page and its editable sections.
    public function getPage(Request $req): Response
    {
        return Response::api(HttpStatus::OK, PageService::getPage($req->valid['params']['pageId']));
    }
}
