<?php
// Thrown anywhere in the app; the kernel turns it into a JSON response.
// `details` carries extra machine-readable info (e.g. ['retryAfter' => 42]).

declare(strict_types=1);

namespace Miam\Http;

final class ApiError extends \RuntimeException
{
    /**
     * @param list<array{path: string, message: string}> $errors
     * @param array<string, mixed>|null $details
     */
    public function __construct(
        public readonly int $statusCode,
        string $message,
        public readonly array $errors = [],
        public readonly ?array $details = null,
    ) {
        parent::__construct($message);
    }
}
