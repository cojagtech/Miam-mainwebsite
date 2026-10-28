<?php
// Email-code sign-up and login.
//
// Sign-up: requestSignupOtp(name, email) → email code → verifySignup(email, otp)
//          → account created as 'unauthorized' (not logged in). An existing email gets
//          "User already exists".
// Login:   requestLoginOtp(email) → email code → verifyLogin(email, otp) → logged in.
//          Only admins and the super admin can log in; unauthorized accounts get ACCESS_PENDING.
//
// $ctx is ['ip' => …, 'requestId' => …] from the controller, used only for the audit log.

declare(strict_types=1);

namespace Miam\Services;

use Miam\Config;
use Miam\Constants\Auth;
use Miam\Constants\ErrorCodes;
use Miam\Constants\HttpStatus;
use Miam\Constants\Messages;
use Miam\Constants\Roles;
use Miam\Http\ApiError;
use Miam\Providers\Mail;
use Miam\Repositories\AdminsRepository;
use Miam\Repositories\AuditLogRepository;
use Miam\Support\Logger;

final class AuthService
{
    private static function isSignupAllowed(string $email): bool
    {
        $allow = Config::get()->signupAllowList;
        if (in_array('*', $allow, true)) return true;
        $domain = substr($email, strrpos($email, '@'));
        return in_array($email, $allow, true) || in_array($domain, $allow, true);
    }

    /** @return array{0: string, 1: string, 2: string} subject, text, html */
    private static function otpEmail(string $purpose, string $code): array
    {
        $minutes = (int) round(OtpService::ttlSeconds() / 60);
        $action = $purpose === Auth::OTP_SIGNUP ? 'create your account' : 'log in';
        $subject = $purpose === Auth::OTP_SIGNUP ? 'Your Mïam Admin sign-up code' : 'Your Mïam Admin login code';

        $text = implode("\n", [
            "Your code to $action on the Mïam Admin Panel is: $code",
            '',
            "It expires in $minutes minutes and can be used once.",
            "If you didn't request this, you can ignore this email.",
        ]);

        $html = <<<HTML
            <div style="font-family:Arial,sans-serif;max-width:440px;margin:auto;color:#1f2937">
              <h2 style="color:#0b1f4d;margin-bottom:4px">Mïam Admin Panel</h2>
              <p>Use this code to $action:</p>
              <p style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#1e3a8a;margin:16px 0">$code</p>
              <p style="color:#6b7280;font-size:14px">It expires in $minutes minutes and can be used once.<br>
              If you didn't request this, you can ignore this email.</p>
            </div>
            HTML;

        return [$subject, $text, $html];
    }

    private static function sendCode(string $purpose, string $email, string $code): void
    {
        [$subject, $text, $html] = self::otpEmail($purpose, $code);
        try {
            Mail::send($email, $subject, $text, $html);
        } catch (\Throwable $e) {
            // Don't leave an unsent code blocking the resend cooldown.
            try { OtpService::revoke($purpose, $email); } catch (\Throwable) {}
            Logger::error('Failed to send OTP email', ['err' => $e, 'purpose' => $purpose]);
            throw new ApiError(HttpStatus::BAD_GATEWAY, Messages::MAIL_FAILED);
        }
    }

    public static function audit(string $action, ?array $admin, array $ctx, array $details = []): void
    {
        try {
            AuditLogRepository::create(['action' => $action, 'admin' => $admin, 'details' => $details] + $ctx);
        } catch (\Throwable $e) {
            Logger::error('Failed to write audit log', ['err' => $e, 'action' => $action]);
        }
    }

    private static function assertCanLogIn(array $admin): void
    {
        if (!in_array($admin['role'], Roles::STAFF, true)) {
            throw new ApiError(HttpStatus::FORBIDDEN, Messages::ACCESS_PENDING, [], ['code' => ErrorCodes::ACCESS_PENDING]);
        }
    }

    private static function pendingResponse(string $email): array
    {
        return ['email' => $email, 'expiresInSeconds' => OtpService::ttlSeconds(), 'resendInSeconds' => OtpService::resendSeconds()];
    }

    public static function requestSignupOtp(string $name, string $email): array
    {
        if (AdminsRepository::findByEmail($email)) throw new ApiError(HttpStatus::CONFLICT, Messages::USER_EXISTS);
        if (!self::isSignupAllowed($email)) throw new ApiError(HttpStatus::FORBIDDEN, Messages::SIGNUP_NOT_ALLOWED);
        $code = OtpService::issue(Auth::OTP_SIGNUP, $email, ['name' => $name]);
        self::sendCode(Auth::OTP_SIGNUP, $email, $code);
        return self::pendingResponse($email);
    }

    // Creates the account as 'unauthorized'. No session is started: the super admin has to
    // approve the account (Access Requests) before it can log in.
    public static function verifySignup(string $email, string $otp, array $ctx): array
    {
        $meta = OtpService::verify(Auth::OTP_SIGNUP, $email, $otp);
        $admin = AdminsRepository::create((string) ($meta['name'] ?? ''), $email);
        if (!$admin) throw new ApiError(HttpStatus::CONFLICT, Messages::USER_EXISTS);
        self::audit(Auth::AUDIT_SIGNUP, $admin, $ctx);
        return $admin;
    }

    public static function requestLoginOtp(string $email): array
    {
        $admin = AdminsRepository::findByEmail($email);
        if (!$admin) throw new ApiError(HttpStatus::NOT_FOUND, Messages::USER_NOT_FOUND);
        self::assertCanLogIn($admin);
        $code = OtpService::issue(Auth::OTP_LOGIN, $email);
        self::sendCode(Auth::OTP_LOGIN, $email, $code);
        return self::pendingResponse($email);
    }

    /** @return array{admin: array, token: string} */
    public static function verifyLogin(string $email, string $otp, array $ctx): array
    {
        OtpService::verify(Auth::OTP_LOGIN, $email, $otp);
        $existing = AdminsRepository::findByEmail($email);
        if (!$existing) throw new ApiError(HttpStatus::NOT_FOUND, Messages::USER_NOT_FOUND);
        self::assertCanLogIn($existing); // the role may have changed since the code was sent
        $admin = AdminsRepository::recordLogin($email);
        self::audit(Auth::AUDIT_LOGIN, $admin, $ctx);
        CleanupService::runIfDue(); // fallback for hosts without the hourly cron job
        return ['admin' => $admin, 'token' => TokenService::sign($admin)];
    }

    public static function logout(?array $admin, array $ctx): void
    {
        if ($admin) self::audit(Auth::AUDIT_LOGOUT, $admin, $ctx);
    }
}
