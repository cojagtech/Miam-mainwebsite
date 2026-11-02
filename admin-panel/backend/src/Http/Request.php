<?php
// The incoming request, read once from PHP's globals. Mirrors what the Node version used from
// Express: method, path, query, headers, cookies, JSON body, ip, protocol, host and a request id.

declare(strict_types=1);

namespace Miam\Http;

use Miam\Constants\HttpStatus;
use Miam\Constants\Messages;

final class Request
{
    public const MAX_BODY_BYTES = 1024 * 1024; // like express.json({ limit: "1mb" })

    public string $id = '';
    /** Route parameters, e.g. ['pageId' => 'home']. */
    public array $params = [];
    /** Validated parts set by the validate middleware: ['params' => …, 'query' => …, 'body' => …]. */
    public array $valid = [];
    /** The logged-in admin (set by Authenticate), or null. */
    public ?array $admin = null;

    private bool $bodyRead = false;
    private mixed $body = null;

    /**
     * @param array<string, string> $headers lower-case names
     * @param array<string, mixed> $query
     * @param array<string, string> $cookies
     * @param array<string, mixed> $files uploaded files, as in PHP's $_FILES
     */
    public function __construct(
        public readonly string $method,
        public readonly string $path,
        public readonly string $originalUrl,
        public readonly array $headers,
        public readonly array $query,
        public readonly array $cookies,
        public readonly string $ip,
        public readonly string $protocol,
        private readonly ?string $rawBody = null,
        public readonly array $files = [],
    ) {
    }

    public static function fromGlobals(int $trustProxy): self
    {
        $headers = [];
        foreach ($_SERVER as $key => $value) {
            if (str_starts_with($key, 'HTTP_')) {
                $headers[strtolower(str_replace('_', '-', substr($key, 5)))] = (string) $value;
            }
        }
        if (isset($_SERVER['CONTENT_TYPE'])) $headers['content-type'] = (string) $_SERVER['CONTENT_TYPE'];
        if (isset($_SERVER['CONTENT_LENGTH'])) $headers['content-length'] = (string) $_SERVER['CONTENT_LENGTH'];

        $uri = (string) ($_SERVER['REQUEST_URI'] ?? '/');
        $path = (string) (parse_url($uri, PHP_URL_PATH) ?? '/');
        parse_str((string) (parse_url($uri, PHP_URL_QUERY) ?? ''), $query);

        $remote = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
        $https = !empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off';
        $protocol = $https ? 'https' : 'http';
        $ip = $remote;

        // Same rule as Express "trust proxy" with a hop count: trust that many proxies.
        if ($trustProxy > 0) {
            if (isset($headers['x-forwarded-for'])) {
                $chain = array_reverse(array_map('trim', explode(',', $headers['x-forwarded-for'])));
                $ip = $chain[min($trustProxy, count($chain)) - 1] ?: $remote;
            }
            if (isset($headers['x-forwarded-proto'])) {
                $protocol = strtolower(trim(explode(',', $headers['x-forwarded-proto'])[0])) === 'https' ? 'https' : 'http';
            }
        }

        return new self(
            strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET')),
            $path === '' ? '/' : $path,
            $uri,
            $headers,
            $query,
            array_map('strval', array_filter($_COOKIE, 'is_string')),
            $ip,
            $protocol,
            files: $_FILES,
        );
    }

    public function header(string $name): ?string
    {
        return $this->headers[strtolower($name)] ?? null;
    }

    public function host(): string
    {
        return $this->headers['host'] ?? '';
    }

    public function cookie(string $name): ?string
    {
        return $this->cookies[$name] ?? null;
    }

    public function isSafeMethod(): bool
    {
        return in_array($this->method, ['GET', 'HEAD', 'OPTIONS'], true);
    }

    /**
     * The JSON body (objects as stdClass, so {} and [] stay distinct), or null when the request
     * has no JSON body. Only application/json (and +json) is parsed, like express.json().
     */
    public function body(): mixed
    {
        if ($this->bodyRead) return $this->body;
        $this->bodyRead = true;

        $type = strtolower($this->header('content-type') ?? '');
        if (!preg_match('#^application/([\w.+-]+\+)?json\b#', $type)) return $this->body = null;

        $length = (int) ($this->header('content-length') ?? 0);
        if ($length > self::MAX_BODY_BYTES) throw new ApiError(HttpStatus::PAYLOAD_TOO_LARGE, Messages::BODY_TOO_LARGE);

        $raw = $this->rawBody ?? (string) file_get_contents('php://input', false, null, 0, self::MAX_BODY_BYTES + 1);
        if (strlen($raw) > self::MAX_BODY_BYTES) throw new ApiError(HttpStatus::PAYLOAD_TOO_LARGE, Messages::BODY_TOO_LARGE);
        if (trim($raw) === '') return $this->body = null;

        try {
            $decoded = json_decode($raw, false, 64, JSON_THROW_ON_ERROR | JSON_BIGINT_AS_STRING);
        } catch (\JsonException) {
            throw new ApiError(HttpStatus::BAD_REQUEST, Messages::INVALID_JSON);
        }
        // Strict mode, like body-parser: only objects and arrays.
        if (!is_object($decoded) && !is_array($decoded)) throw new ApiError(HttpStatus::BAD_REQUEST, Messages::INVALID_JSON);
        return $this->body = $decoded;
    }
}
