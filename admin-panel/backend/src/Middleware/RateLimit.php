<?php
// Per-IP request limits in fixed 15-minute windows, like express-rate-limit in the Node version
// (counters in miam_rate_limits because PHP keeps nothing between requests).
//
//   RateLimit::api()         general ceiling for the whole API (300)
//   RateLimit::otpRequest()  sending codes costs an email each time, so this one is strict
//   RateLimit::otpVerify()   verification attempts
//
// Sends the draft-7 RateLimit / RateLimit-Policy headers. If the counter table can't be reached
// the request is let through (logged): a broken limiter must not lock admins out.

declare(strict_types=1);

namespace Miam\Middleware;

use Miam\Config;
use Miam\Constants\HttpStatus;
use Miam\Constants\Messages;
use Miam\Http\ApiError;
use Miam\Http\ErrorHandler;
use Miam\Http\Request;
use Miam\Http\Response;
use Miam\Repositories\RateLimitsRepository;
use Miam\Support\Logger;

final class RateLimit
{
    private function __construct(private readonly string $name, private readonly int $limit, private readonly string $message)
    {
    }

    public static function api(): self
    {
        return new self('api', Config::get()->rateLimit['api'], Messages::TOO_MANY_REQUESTS);
    }

    public static function otpRequest(): self
    {
        return new self('otpRequest', Config::get()->rateLimit['otpRequest'], 'Too many code requests from this network. Please try again later.');
    }

    public static function otpVerify(): self
    {
        return new self('otpVerify', Config::get()->rateLimit['otpVerify'], 'Too many verification attempts. Please try again later.');
    }

    public function __invoke(Request $req, callable $next): Response
    {
        $window = Config::get()->rateLimit['windowSeconds'];
        try {
            ['hits' => $hits, 'resetIn' => $resetIn] = RateLimitsRepository::hit("{$this->name}:{$req->ip}", $window);
        } catch (\Throwable $e) {
            Logger::warn("Rate limiter unavailable ({$this->name}); request allowed", ['err' => $e]);
            return $next($req);
        }

        $limit = $this->limit;
        $headers = static fn (Response $res): Response => $res
            ->header('RateLimit-Policy', "$limit;w=$window")
            ->header('RateLimit', sprintf('limit=%d, remaining=%d, reset=%d', $limit, max(0, $limit - $hits), $resetIn));

        if ($hits > $this->limit) {
            return $headers(ErrorHandler::respond(
                new ApiError(HttpStatus::TOO_MANY_REQUESTS, $this->message, [], ['retryAfter' => max(1, $resetIn)]),
                $req,
            ));
        }

        try {
            $res = $next($req);
        } catch (\Throwable $e) {
            $res = ErrorHandler::respond($e, $req);
        }
        return $headers($res);
    }
}
