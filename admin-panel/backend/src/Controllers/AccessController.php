<?php

declare(strict_types=1);

namespace Miam\Controllers;

use Miam\Constants\HttpStatus;
use Miam\Constants\Messages;
use Miam\Http\Request;
use Miam\Http\Response;
use Miam\Services\AccessService;

final class AccessController
{
    public function list(Request $req): Response
    {
        return Response::api(HttpStatus::OK, AccessService::listAccounts($req->valid['query']['role'] ?? null));
    }

    public function pendingCount(Request $req): Response
    {
        return Response::api(HttpStatus::OK, ['count' => AccessService::pendingCount()]);
    }

    public function updateRole(Request $req): Response
    {
        $account = AccessService::updateRole(
            $req->valid['params']['id'],
            $req->valid['body']['role'],
            $req->admin,
            ['ip' => $req->ip, 'requestId' => $req->id],
        );
        return Response::api(HttpStatus::OK, ['account' => $account], Messages::ROLE_UPDATED);
    }
}
