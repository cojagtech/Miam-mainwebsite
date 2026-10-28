<?php
// Issues and checks one-time email codes.
// Only an HMAC of each code is stored, codes are single-use, expire after OTP_TTL_MINUTES,
// allow OTP_MAX_ATTEMPTS wrong tries, and can't be re-sent during OTP_RESEND_SECONDS.

declare(strict_types=1);

namespace Miam\Services;

use Miam\Config;
use Miam\Constants\HttpStatus;
use Miam\Constants\Messages;
use Miam\Http\ApiError;
use Miam\Repositories\OtpCodesRepository;

final class OtpService
{
    private static function hashCode(string $purpose, string $email, string $code): string
    {
        return hash_hmac('sha256', "$purpose:$email:$code", Config::get()->jwtSecret, true);
    }

    // Creates a new code (replacing any earlier one) and returns it in plain text so the caller
    // can email it. $meta is handed back by verify() — e.g. the name typed at sign-up.
    public static function issue(string $purpose, string $email, array $meta = []): string
    {
        $otp = Config::get()->otp;
        $code = str_pad((string) random_int(0, 10 ** $otp['length'] - 1), $otp['length'], '0', STR_PAD_LEFT);
        $result = OtpCodesRepository::upsert($purpose, $email, self::hashCode($purpose, $email, $code), $meta, $otp['ttlSeconds'], $otp['resendSeconds']);

        if (!$result['saved']) {
            throw new ApiError(
                HttpStatus::TOO_MANY_REQUESTS,
                "Please wait {$result['waitSeconds']}s before requesting a new code",
                [],
                ['retryAfter' => $result['waitSeconds']],
            );
        }
        return $code;
    }

    // Returns the stored meta when the code matches; the code is then used up.
    public static function verify(string $purpose, string $email, string $code): array
    {
        $entry = OtpCodesRepository::findValid($purpose, $email);
        if (!$entry) throw new ApiError(HttpStatus::BAD_REQUEST, Messages::OTP_EXPIRED);

        $submitted = self::hashCode($purpose, $email, $code);
        if (!hash_equals($entry['code_hash'], $submitted)) {
            $left = OtpCodesRepository::recordFailedAttempt($purpose, $email, Config::get()->otp['maxAttempts']);
            if ($left === 0) throw new ApiError(HttpStatus::BAD_REQUEST, Messages::OTP_TOO_MANY_ATTEMPTS);
            throw new ApiError(
                HttpStatus::BAD_REQUEST,
                "Incorrect code. $left attempt" . ($left === 1 ? '' : 's') . ' left.',
                [],
                ['attemptsLeft' => $left],
            );
        }

        // Another request may have used the code a moment ago — then it no longer counts.
        $meta = OtpCodesRepository::consume($purpose, $email, $submitted);
        if ($meta === null) throw new ApiError(HttpStatus::BAD_REQUEST, Messages::OTP_EXPIRED);
        return $meta;
    }

    public static function revoke(string $purpose, string $email): void
    {
        OtpCodesRepository::delete($purpose, $email);
    }

    public static function ttlSeconds(): int
    {
        return Config::get()->otp['ttlSeconds'];
    }

    public static function resendSeconds(): int
    {
        return Config::get()->otp['resendSeconds'];
    }
}
