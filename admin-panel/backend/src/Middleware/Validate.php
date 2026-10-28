<?php
// Validate::with(['body' => …, 'params' => …, 'query' => …]) — each an object Schema.
// Cleaned values (trimmed, lower-cased) go to $req->valid[part] as arrays; errors become one
// 422 with [{ path: "body.email", message }], like validate.middleware.js.

declare(strict_types=1);

namespace Miam\Middleware;

use Miam\Constants\HttpStatus;
use Miam\Constants\Messages;
use Miam\Http\ApiError;
use Miam\Http\Request;
use Miam\Http\Response;
use Miam\Validation\Schema;

final class Validate
{
    /** @param array<string, Schema> $schemas */
    private function __construct(private readonly array $schemas)
    {
    }

    /** @param array<string, Schema> $schemas */
    public static function with(array $schemas): self
    {
        return new self($schemas);
    }

    public function __invoke(Request $req, callable $next): Response
    {
        $errors = [];
        $req->valid = [];

        foreach (['params', 'query', 'body'] as $part) {
            if (!isset($this->schemas[$part])) continue;
            $input = match ($part) {
                'params' => (object) $req->params,
                'query' => self::toObject($req->query),
                'body' => $req->body() ?? new \stdClass(),
            };
            [$value, $partErrors] = $this->schemas[$part]->validate($input);
            foreach ($partErrors as $e) {
                $errors[] = ['path' => implode('.', [$part, ...$e['path']]), 'message' => str_replace('"', '', $e['message'])];
            }
            if (!$partErrors) $req->valid[$part] = $value;
        }

        if ($errors) throw new ApiError(HttpStatus::UNPROCESSABLE_ENTITY, Messages::VALIDATION_FAILED, $errors);
        return $next($req);
    }

    // Query strings arrive as nested PHP arrays; give the validator the same shape as a JSON object.
    private static function toObject(array $query): \stdClass
    {
        $obj = new \stdClass();
        foreach ($query as $k => $v) $obj->{$k} = is_array($v) ? self::toObject($v) : $v;
        return $obj;
    }
}
