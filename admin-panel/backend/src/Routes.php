<?php
// Every API route, mounted under /api/v1 — the same paths as backend-node/src/routes/.

declare(strict_types=1);

namespace Miam;

use Miam\Constants\Roles;
use Miam\Controllers\AccessController;
use Miam\Controllers\AuthController;
use Miam\Controllers\ContentController;
use Miam\Controllers\HealthController;
use Miam\Controllers\PagesController;
use Miam\Controllers\UploadsController;
use Miam\Http\Router;
use Miam\Middleware\Authenticate;
use Miam\Middleware\Authorize;
use Miam\Middleware\RateLimit;
use Miam\Middleware\Validate;
use Miam\Validation\AccessRules;
use Miam\Validation\AuthRules;
use Miam\Validation\ContentRules;

final class Routes
{
    public static function build(): Router
    {
        $router = new Router('/api/v1');

        $router->get('/health', [HealthController::class, 'check']);

        $router->group('/auth', [], static function (Router $r): void {
            $r->post('/signup/request-otp', [AuthController::class, 'requestSignupOtp'], [RateLimit::otpRequest(), Validate::with(AuthRules::signupRequest())]);
            $r->post('/signup/verify', [AuthController::class, 'verifySignup'], [RateLimit::otpVerify(), Validate::with(AuthRules::verifyOtp())]);
            $r->post('/login/request-otp', [AuthController::class, 'requestLoginOtp'], [RateLimit::otpRequest(), Validate::with(AuthRules::loginRequest())]);
            $r->post('/login/verify', [AuthController::class, 'verifyLogin'], [RateLimit::otpVerify(), Validate::with(AuthRules::verifyOtp())]);
            $r->post('/logout', [AuthController::class, 'logout'], [Authenticate::optional()]);
            $r->get('/me', [AuthController::class, 'me'], [Authenticate::required()]);
        });

        // Access Requests — super admin only.
        $router->group('/access', [Authenticate::required(), Authorize::roles(Roles::SUPER_ADMIN)], static function (Router $r): void {
            $r->get('/accounts', [AccessController::class, 'list'], [Validate::with(AccessRules::listAccounts())]);
            $r->get('/pending-count', [AccessController::class, 'pendingCount']);
            $r->patch('/accounts/:id/role', [AccessController::class, 'updateRole'], [Validate::with(AccessRules::updateRole())]);
        });

        // Page tree and details — admins and the super admin.
        $router->group('/pages', [Authenticate::required()], static function (Router $r): void {
            $r->get('/tree', [PagesController::class, 'getTree']);
            $r->get('/:pageId', [PagesController::class, 'getPage'], [Validate::with(ContentRules::getPage())]);
        });

        // Editing website content — admins and the super admin.
        $router->group('/content', [Authenticate::required()], static function (Router $r): void {
            $r->get('/:pageId/:sectionId', [ContentController::class, 'getSection'], [Validate::with(ContentRules::getSection())]);
            $r->patch('/:pageId/:sectionId', [ContentController::class, 'updateSection'], [Validate::with(ContentRules::updateSection())]);
            $r->get('/:pageId/:sectionId/history', [ContentController::class, 'listHistory'], [Validate::with(ContentRules::history())]);
            $r->post('/:pageId/:sectionId/history/:backupId/restore', [ContentController::class, 'restoreVersion'], [Validate::with(ContentRules::restore())]);
        });

        // Uploading images into the website — admins and the super admin.
        $router->group('/uploads', [Authenticate::required()], static function (Router $r): void {
            $r->post('/images', [UploadsController::class, 'uploadImage']);
        });

        return $router;
    }
}
