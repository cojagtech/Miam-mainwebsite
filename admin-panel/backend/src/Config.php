<?php
// Reads backend/.env once, validates it and exposes read-only settings.
// Nothing else in the app reads the environment directly. Same keys, defaults and production
// checks as backend-node/src/config/env.js, except APP_ENV (was NODE_ENV) and DB_* (was DATABASE_URL).

declare(strict_types=1);

namespace Miam;

use Miam\Support\Paths;

final class Config
{
    private static ?self $instance = null;

    public readonly string $env;
    public readonly bool $isProd;
    public readonly string $logLevel;
    public readonly int $trustProxy;

    /** @var array{siteRoot: string, adminFrontend: string, migrations: string, storage: string} */
    public readonly array $paths;
    public readonly ?string $siteUrl;

    /** @var array{host: string, port: int, name: string, user: string, pass: string} */
    public readonly array $db;

    public readonly string $jwtSecret;
    public readonly int $backupKeep;
    public readonly int $auditRetentionDays;
    /** @var array{idleSeconds: int, maxSeconds: int} */
    public readonly array $session;
    /** @var array{name: string, path: string, secure: bool} */
    public readonly array $cookie;
    /** @var list<string> */
    public readonly array $corsOrigins;
    /** @var list<string> */
    public readonly array $signupAllowList;
    /** @var array{length: int, ttlSeconds: int, maxAttempts: int, resendSeconds: int} */
    public readonly array $otp;
    /** @var array{windowSeconds: int, api: int, otpRequest: int, otpVerify: int} */
    public readonly array $rateLimit;
    /** @var array{transport: string, from: ?string, smtp: array{host: ?string, port: int, secure: bool, user: string, pass: string}} */
    public readonly array $mail;

    public static function get(): self
    {
        return self::$instance ??= new self(self::readEnv(BACKEND_ROOT . '/.env'));
    }

    /** @param array<string, string> $env */
    private function __construct(array $env)
    {
        $v = new ConfigValidator($env);

        $this->env = $v->oneOf('APP_ENV', ['development', 'production'], 'development');
        $port = $v->int('DB_PORT', 3306, 1, 65535);
        $siteRoot = $v->string('SITE_ROOT', '../../frontend');
        $siteUrl = $v->url('SITE_URL');

        $db = [
            'host' => $v->string('DB_HOST', 'localhost'),
            'port' => $port,
            'name' => $v->required('DB_NAME'),
            'user' => $v->required('DB_USER'),
            'pass' => $v->string('DB_PASS', ''),
        ];

        $jwtSecret = $v->required('JWT_SECRET', minLength: 32);
        $idleMinutes = $v->int('SESSION_IDLE_MINUTES', 30, 5, 240);
        $maxHours = $v->int('SESSION_MAX_HOURS', 12, 1, 24);
        $corsOrigin = $v->string('CORS_ORIGIN', '');
        $signup = $v->string('SIGNUP_ALLOWED_EMAILS', '');

        $otpTtl = $v->int('OTP_TTL_MINUTES', 10, 1, 30);
        $otpAttempts = $v->int('OTP_MAX_ATTEMPTS', 5, 1, 10);
        $otpResend = $v->int('OTP_RESEND_SECONDS', 60, 0);
        $otpRequestLimit = $v->int('OTP_REQUEST_LIMIT', 5, 1);
        $otpVerifyLimit = $v->int('OTP_VERIFY_LIMIT', 10, 1);

        $backupKeep = $v->int('BACKUP_KEEP', 10, 1, 500);
        $auditDays = $v->int('AUDIT_RETENTION_DAYS', 15, 1, 3650);

        $transport = $v->oneOf('MAIL_TRANSPORT', ['smtp', 'console'], 'console');
        $smtpHost = $transport === 'smtp' ? $v->required('SMTP_HOST') : $v->optional('SMTP_HOST');
        $smtpPort = $v->int('SMTP_PORT', 587, 1, 65535);
        $smtpSecure = $v->bool('SMTP_SECURE', false);
        $mailFrom = $transport === 'smtp' ? $v->required('MAIL_FROM') : $v->optional('MAIL_FROM');

        $logLevel = $v->oneOf('LOG_LEVEL', ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'], 'info');
        // Number of reverse proxies in front of PHP (0 on cPanel: Apache runs PHP directly).
        $trustProxy = $v->int('TRUST_PROXY', 0, 0, 5);

        $v->throwIfInvalid();

        $isProd = $this->env === 'production';
        $list = static fn (string $value): array =>
            array_values(array_filter(array_map(static fn ($s) => strtolower(trim($s)), explode(',', $value)), 'strlen'));
        $signupAllowList = $list($signup);

        if ($isProd && $transport !== 'smtp') {
            throw new ConfigException('Invalid environment: MAIL_TRANSPORT must be "smtp" in production');
        }
        if ($isProd && preg_match('/change-me/i', $jwtSecret)) {
            throw new ConfigException('Invalid environment: JWT_SECRET still has the example value');
        }
        if ($isProd && in_array('*', $signupAllowList, true)) {
            throw new ConfigException('Invalid environment: SIGNUP_ALLOWED_EMAILS cannot be "*" in production');
        }

        $this->isProd = $isProd;
        $this->logLevel = $logLevel;
        $this->trustProxy = $trustProxy;
        $this->paths = [
            'siteRoot' => Paths::resolve(BACKEND_ROOT, $siteRoot),
            'adminFrontend' => Paths::resolve(BACKEND_ROOT, '../frontend'),
            'migrations' => Paths::resolve(BACKEND_ROOT, '../database/migrations-mysql'),
            'storage' => Paths::resolve(BACKEND_ROOT, 'storage'),
        ];
        $this->siteUrl = $siteUrl !== '' ? $siteUrl : null;
        $this->db = $db;
        $this->jwtSecret = $jwtSecret;
        $this->backupKeep = $backupKeep;
        $this->auditRetentionDays = $auditDays;
        $this->session = ['idleSeconds' => $idleMinutes * 60, 'maxSeconds' => $maxHours * 3600];
        $this->cookie = ['name' => 'miam_admin', 'path' => '/api', 'secure' => $isProd];
        $this->corsOrigins = array_values(array_filter(array_map('trim', explode(',', $corsOrigin)), 'strlen'));
        $this->signupAllowList = $signupAllowList;
        $this->otp = ['length' => 6, 'ttlSeconds' => $otpTtl * 60, 'maxAttempts' => $otpAttempts, 'resendSeconds' => $otpResend];
        $this->rateLimit = ['windowSeconds' => 15 * 60, 'api' => 300, 'otpRequest' => $otpRequestLimit, 'otpVerify' => $otpVerifyLimit];
        $this->mail = [
            'transport' => $transport,
            'from' => $mailFrom,
            'smtp' => [
                'host' => $smtpHost,
                'port' => $smtpPort,
                'secure' => $smtpSecure,
                'user' => $v->string('SMTP_USER', ''),
                'pass' => $v->string('SMTP_PASS', ''),
            ],
        ];
    }

    /**
     * Minimal .env reader (dotenv rules we rely on): KEY=value, # comments, optional quotes,
     * inline "# comment" after unquoted values. Real environment variables win over the file.
     *
     * @return array<string, string>
     */
    private static function readEnv(string $file): array
    {
        $values = [];
        if (is_file($file)) {
            foreach (preg_split('/\r\n|\r|\n/', (string) file_get_contents($file)) as $line) {
                if (!preg_match('/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/', $line, $m)) continue;
                $raw = $m[2];
                if (preg_match('/^"((?:[^"\\\\]|\\\\.)*)"/', $raw, $q)) {
                    $value = str_replace(['\\n', '\\"', '\\\\'], ["\n", '"', '\\'], $q[1]);
                } elseif (preg_match("/^'([^']*)'/", $raw, $q)) {
                    $value = $q[1];
                } else {
                    $value = trim(preg_replace('/\s+#.*$/', '', $raw));
                }
                $values[$m[1]] = $value;
            }
        }
        foreach ($values as $key => $value) {
            $real = getenv($key);
            if ($real !== false) $values[$key] = $real;
        }
        return $values;
    }
}
