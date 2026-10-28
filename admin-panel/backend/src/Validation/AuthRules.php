<?php
// Request schemas for /auth — same rules and messages as backend-node/src/validators/auth.validator.js.

declare(strict_types=1);

namespace Miam\Validation;

final class AuthRules
{
    private static function email(): Schema
    {
        return Schema::string()->trim()->lowercase()->max(254)->email()->required()->messages([
            'string.email' => 'Enter a valid email address',
            'string.empty' => 'Email is required',
            'any.required' => 'Email is required',
        ]);
    }

    private static function name(): Schema
    {
        return Schema::string()->trim()->min(2)->max(80)->pattern("/^[\p{L}\p{M} .'-]+$/u")->required()->messages([
            'string.pattern.base' => "Name can only contain letters, spaces and . ' -",
            'string.min' => 'Name must be at least 2 characters',
            'string.empty' => 'Name is required',
            'any.required' => 'Name is required',
        ]);
    }

    private static function otp(): Schema
    {
        return Schema::string()->trim()->pattern('/^\d{6}$/')->required()->messages([
            'string.pattern.base' => 'Code must be 6 digits',
            'string.empty' => 'Code is required',
            'any.required' => 'Code is required',
        ]);
    }

    public static function signupRequest(): array
    {
        return ['body' => Schema::object(['name' => self::name(), 'email' => self::email()])];
    }

    public static function loginRequest(): array
    {
        return ['body' => Schema::object(['email' => self::email()])];
    }

    public static function verifyOtp(): array
    {
        return ['body' => Schema::object(['email' => self::email(), 'otp' => self::otp()])];
    }
}
