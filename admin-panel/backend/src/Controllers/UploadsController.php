<?php

declare(strict_types=1);

namespace Miam\Controllers;

use Miam\Constants\HttpStatus;
use Miam\Constants\Messages;
use Miam\Http\Request;
use Miam\Http\Response;
use Miam\Services\ImageUploadService;

final class UploadsController
{
    public function uploadImage(Request $req): Response
    {
        $result = ImageUploadService::store($req, ['ip' => $req->ip, 'requestId' => $req->id]);
        return Response::api(HttpStatus::CREATED, $result, Messages::IMAGE_UPLOADED);
    }
}
