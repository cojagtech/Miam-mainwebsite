<?php
// Front controller: every request to the admin panel (UI at /admin, API at /api/v1) ends up here.
// On cPanel it is required by the 2-file stub in the subdomain's web folder
// (deploy/cpanel-admin-web/); locally by dev-router.php or Apache with this folder as root.

declare(strict_types=1);

require __DIR__ . '/../src/bootstrap.php';

Miam\Kernel::handle();
