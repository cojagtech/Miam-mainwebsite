<?php

declare(strict_types=1);

namespace Miam\Controllers;

use Miam\Constants\HttpStatus;
use Miam\Constants\Messages;
use Miam\Http\Request;
use Miam\Http\Response;
use Miam\Services\AuthService;
use Miam\Services\TokenService;
use Miam\Support\SessionCookie;
use Miam\Support\SiteUrl;

final class AuthController
{
    private static function ctx(Request $req): array
    {
        return ['ip' => $req->ip, 'requestId' => $req->id];
    }

    public function requestSignupOtp(Request $req): Response
    {
        $body = $req->valid['body'];
        return Response::api(HttpStatus::OK, AuthService::requestSignupOtp($body['name'], $body['email']), Messages::OTP_SENT);
    }

    // No session: the new account is unauthorized until the super admin approves it, so the
    // frontend sends the person on to the public website (`redirectTo`).
    public function verifySignup(Request $req): Response
    {
        $body = $req->valid['body'];
        $admin = AuthService::verifySignup($body['email'], $body['otp'], self::ctx($req));
        return Response::api(HttpStatus::CREATED, ['admin' => $admin, 'redirectTo' => SiteUrl::home($req)], Messages::SIGNUP_PENDING);
    }

    public function requestLoginOtp(Request $req): Response
    {
        return Response::api(HttpStatus::OK, AuthService::requestLoginOtp($req->valid['body']['email']), Messages::OTP_SENT);
    }

    public function verifyLogin(Request $req): Response
    {
        $body = $req->valid['body'];
        ['admin' => $admin, 'token' => $token] = AuthService::verifyLogin($body['email'], $body['otp'], self::ctx($req));
        $res = Response::api(HttpStatus::OK, ['admin' => $admin, 'idleTimeoutSeconds' => TokenService::idleSeconds()], Messages::LOGIN_SUCCESS);
        return SessionCookie::set($res, $token);
    }

    public function logout(Request $req): Response
    {
        AuthService::logout($req->admin, self::ctx($req));
        return SessionCookie::clear(Response::api(HttpStatus::OK, null, Messages::LOGOUT_SUCCESS));
    }

    // Also the frontend's keep-alive: Authenticate renews the session on every call.
    // `siteUrl` is where the public website lives, for preview links and image thumbnails.
    public function me(Request $req): Response
    {
        return Response::api(HttpStatus::OK, [
            'admin' => $req->admin,
            'siteUrl' => SiteUrl::base($req),
            'idleTimeoutSeconds' => TokenService::idleSeconds(),
        ]);
    }
}
