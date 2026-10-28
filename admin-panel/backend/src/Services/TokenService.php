<?php
// Session tokens: JWT (HS256), the same format and claims as jsonwebtoken in the Node version.
// Each token is short-lived (SESSION_IDLE_MINUTES) and is re-issued on every authenticated
// request, so a session ends after that long without activity. `authTime` (when the email code
// was entered) is carried over on renewal and caps the whole session at SESSION_MAX_HOURS.

declare(strict_types=1);

namespace Miam\Services;

use Miam\Config;

final class TokenService
{
    private const ISSUER = 'miam-admin';
    private const AUDIENCE = 'miam-admin';

    // $authTime defaults to now, i.e. a fresh login.
    public static function sign(array $admin, ?int $authTime = null): string
    {
        $now = time();
        $payload = [
            'sub' => $admin['id'],
            'email' => $admin['email'],
            'authTime' => $authTime ?? $now,
            'iat' => $now,
            'exp' => $now + Config::get()->session['idleSeconds'],
            'aud' => self::AUDIENCE,
            'iss' => self::ISSUER,
        ];
        $segments = [self::b64(json_encode(['alg' => 'HS256', 'typ' => 'JWT'])), self::b64(json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE))];
        $segments[] = self::b64(hash_hmac('sha256', implode('.', $segments), Config::get()->jwtSecret, true));
        return implode('.', $segments);
    }

    // Returns the payload, or null if the token is invalid, idle-expired or past the max age.
    public static function verify(string $token): ?array
    {
        $parts = explode('.', $token);
        if (count($parts) !== 3) return null;
        [$h, $p, $s] = $parts;

        $header = json_decode((string) self::unb64($h), true);
        if (!is_array($header) || ($header['alg'] ?? null) !== 'HS256') return null;

        $expected = hash_hmac('sha256', "$h.$p", Config::get()->jwtSecret, true);
        if (!hash_equals($expected, (string) self::unb64($s))) return null;

        $payload = json_decode((string) self::unb64($p), true);
        if (!is_array($payload)) return null;

        $now = time();
        if (!is_int($payload['exp'] ?? null) || $now >= $payload['exp']) return null;
        if (($payload['iss'] ?? null) !== self::ISSUER || ($payload['aud'] ?? null) !== self::AUDIENCE) return null;
        if (!is_string($payload['sub'] ?? null)) return null;
        if (!is_int($payload['authTime'] ?? null) || $now - $payload['authTime'] > Config::get()->session['maxSeconds']) return null;
        return $payload;
    }

    public static function idleSeconds(): int
    {
        return Config::get()->session['idleSeconds'];
    }

    private static function b64(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }

    private static function unb64(string $data): string|false
    {
        if (!preg_match('/^[A-Za-z0-9_-]*$/', $data)) return false;
        return base64_decode(strtr($data, '-_', '+/') . str_repeat('=', (4 - strlen($data) % 4) % 4), true);
    }
}
