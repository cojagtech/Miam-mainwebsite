<?php
// Copy this file and .htaccess into the web folder of admin.miamcharitabletrust.com
// (/home3/surja8og/admin.miamcharitabletrust.com/). It hands every request to the backend,
// which lives outside the web folder in /home3/surja8og/miam-admin/, so .env, code and logs
// can never be downloaded.

require dirname(__DIR__) . '/miam-admin/backend/public/index.php';
