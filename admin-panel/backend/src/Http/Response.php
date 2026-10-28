<?php
// An outgoing response: status, headers, cookies and a body (a string, or a file to stream).

declare(strict_types=1);

namespace Miam\Http;

use Miam\Constants\HttpStatus;
use Miam\Constants\Messages;

final class Response
{
    /** @var array<string, string> header name => value (last one wins) */
    private array $headers = [];
    /** @var list<array{name: string, value: string, options: array}> */
    private array $cookies = [];
    private ?string $file = null;
    private ?array $fileRange = null;

    public function __construct(public int $status = HttpStatus::OK, private string $body = '')
    {
    }

    // { success, statusCode, message, data }, the same envelope as ApiResponse in Node.
    public static function api(int $status, mixed $data = null, string $message = Messages::OK): self
    {
        return self::json($status, [
            'success' => $status < 400,
            'statusCode' => $status,
            'message' => $message,
            'data' => $data,
        ]);
    }

    public static function json(int $status, mixed $payload): self
    {
        $res = new self($status, json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE | JSON_THROW_ON_ERROR));
        return $res->header('Content-Type', 'application/json; charset=utf-8');
    }

    public static function redirect(string $location, int $status = HttpStatus::FOUND): self
    {
        return (new self($status))->header('Location', $location);
    }

    public static function file(string $path, string $contentType, ?array $range = null): self
    {
        $res = new self($range ? 206 : HttpStatus::OK);
        $res->file = $path;
        $res->fileRange = $range;
        return $res->header('Content-Type', $contentType);
    }

    public function header(string $name, string $value): self
    {
        $this->headers[$name] = $value;
        return $this;
    }

    public function hasHeader(string $name): bool
    {
        foreach ($this->headers as $key => $_) {
            if (strcasecmp($key, $name) === 0) return true;
        }
        return false;
    }

    public function cookie(string $name, string $value, array $options): self
    {
        $this->cookies[] = ['name' => $name, 'value' => $value, 'options' => $options];
        return $this;
    }

    public function body(): string
    {
        return $this->body;
    }

    public function send(bool $headOnly = false): void
    {
        http_response_code($this->status);
        header_remove('X-Powered-By');
        foreach ($this->headers as $name => $value) header("$name: $value");
        foreach ($this->cookies as $c) setcookie($c['name'], $c['value'], $c['options']);

        if ($this->file !== null) {
            [$start, $end] = $this->fileRange ?? [0, filesize($this->file) - 1];
            $length = max(0, $end - $start + 1);
            header('Content-Length: ' . $length);
            if ($headOnly || $length === 0) return;
            $fh = fopen($this->file, 'rb');
            fseek($fh, $start);
            while ($length > 0 && !feof($fh)) {
                $chunk = fread($fh, min(65536, $length));
                if ($chunk === false) break;
                echo $chunk;
                $length -= strlen($chunk);
            }
            fclose($fh);
            return;
        }

        if ($this->body !== '' || $this->status !== HttpStatus::NO_CONTENT) header('Content-Length: ' . strlen($this->body));
        if (!$headOnly) echo $this->body;
    }
}
