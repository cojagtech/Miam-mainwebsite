<?php
// Collects every problem in the environment before failing, so one start-up shows them all.

declare(strict_types=1);

namespace Miam;

final class ConfigValidator
{
    /** @var list<string> */
    private array $errors = [];

    /** @param array<string, string> $env */
    public function __construct(private readonly array $env)
    {
    }

    private function raw(string $key): ?string
    {
        $value = $this->env[$key] ?? null;
        return $value === null || $value === '' ? null : $value;
    }

    public function string(string $key, string $default): string
    {
        return $this->env[$key] ?? $default;
    }

    public function optional(string $key): ?string
    {
        return $this->raw($key);
    }

    public function required(string $key, int $minLength = 0): string
    {
        $value = $this->raw($key);
        if ($value === null) {
            $this->errors[] = "\"$key\" is required";
            return '';
        }
        if (mb_strlen($value) < $minLength) {
            $this->errors[] = "\"$key\" length must be at least $minLength characters long";
        }
        return $value;
    }

    public function int(string $key, int $default, ?int $min = null, ?int $max = null): int
    {
        $value = $this->raw($key);
        if ($value === null) return $default;
        if (!preg_match('/^-?\d+$/', trim($value))) {
            $this->errors[] = "\"$key\" must be a whole number";
            return $default;
        }
        $n = (int) $value;
        if ($min !== null && $n < $min) $this->errors[] = "\"$key\" must be greater than or equal to $min";
        if ($max !== null && $n > $max) $this->errors[] = "\"$key\" must be less than or equal to $max";
        return $n;
    }

    public function bool(string $key, bool $default): bool
    {
        $value = $this->raw($key);
        if ($value === null) return $default;
        $parsed = filter_var($value, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
        if ($parsed === null) {
            $this->errors[] = "\"$key\" must be true or false";
            return $default;
        }
        return $parsed;
    }

    /** @param list<string> $allowed */
    public function oneOf(string $key, array $allowed, string $default): string
    {
        $value = $this->raw($key) ?? $default;
        if (!in_array($value, $allowed, true)) {
            $this->errors[] = "\"$key\" must be one of [" . implode(', ', $allowed) . ']';
            return $default;
        }
        return $value;
    }

    public function url(string $key): string
    {
        $value = $this->raw($key);
        if ($value === null) return '';
        if (!filter_var($value, FILTER_VALIDATE_URL) || !preg_match('#^https?://#i', $value)) {
            $this->errors[] = "\"$key\" must be a valid http(s) URL";
            return '';
        }
        return rtrim($value, '/');
    }

    public function throwIfInvalid(): void
    {
        if ($this->errors) {
            throw new ConfigException("Invalid environment:\n  - " . implode("\n  - ", $this->errors));
        }
    }
}
