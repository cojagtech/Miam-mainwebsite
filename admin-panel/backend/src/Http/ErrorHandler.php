<?php
// Turns any exception into the JSON error format of the Node version:
// { success: false, statusCode, message, errors, details?, requestId, stack? (dev, 5xx) }

declare(strict_types=1);

namespace Miam\Http;

use Miam\Config;
use Miam\Constants\HttpStatus;
use Miam\Constants\Messages;
use Miam\Providers\Database;
use Miam\Support\Logger;

final class ErrorHandler
{
    public static function toApiError(\Throwable $e): ApiError
    {
        if ($e instanceof ApiError) return $e;
        if (Database::isUnavailable($e)) return new ApiError(HttpStatus::SERVICE_UNAVAILABLE, Messages::DB_UNAVAILABLE);
        return new ApiError(HttpStatus::INTERNAL_SERVER_ERROR, Messages::SERVER_ERROR);
    }

    public static function respond(\Throwable $e, Request $req): Response
    {
        $error = self::toApiError($e);

        if ($error->statusCode >= 500) Logger::error('Unhandled error', ['err' => $e]);

        $payload = [
            'success' => false,
            'statusCode' => $error->statusCode,
            'message' => $error->getMessage(),
            'errors' => $error->errors,
        ];
        if ($error->details !== null) $payload['details'] = $error->details;
        $payload['requestId'] = $req->id;
        if (!Config::get()->isProd && $error->statusCode >= 500) $payload['stack'] = (string) $e;

        $res = Response::json($error->statusCode, $payload);
        if (isset($error->details['retryAfter'])) $res->header('Retry-After', (string) $error->details['retryAfter']);
        return $res;
    }

    public static function notFound(Request $req): ApiError
    {
        return new ApiError(HttpStatus::NOT_FOUND, Messages::ROUTE_NOT_FOUND . ": {$req->method} {$req->originalUrl}");
    }
}
