<?php
// Sends email. MAIL_TRANSPORT picks how:
//   smtp    — real delivery through PHPMailer (required in production)
//   console — writes the message to the log (local development; shows in the start-dev window)

declare(strict_types=1);

namespace Miam\Providers;

use Miam\Config;
use Miam\Support\Logger;
use PHPMailer\PHPMailer\PHPMailer;

final class Mail
{
    public static function send(string $to, string $subject, string $text, string $html): void
    {
        $mail = Config::get()->mail;

        if ($mail['transport'] !== 'smtp') {
            Logger::info("\n── email (console transport) ──\nTo: $to\nSubject: $subject\n\n$text\n────────────────");
            return;
        }

        require_once BACKEND_ROOT . '/lib/PHPMailer/Exception.php';
        require_once BACKEND_ROOT . '/lib/PHPMailer/PHPMailer.php';
        require_once BACKEND_ROOT . '/lib/PHPMailer/SMTP.php';

        $smtp = $mail['smtp'];
        $m = new PHPMailer(true); // throws on failure
        $m->isSMTP();
        $m->Host = (string) $smtp['host'];
        $m->Port = $smtp['port'];
        // SMTP_SECURE=true: TLS from the first byte (port 465). Otherwise STARTTLS when offered (587).
        if ($smtp['secure']) $m->SMTPSecure = PHPMailer::ENCRYPTION_SMTPS;
        if ($smtp['user'] !== '') {
            $m->SMTPAuth = true;
            $m->Username = $smtp['user'];
            $m->Password = $smtp['pass'];
        }
        $m->Timeout = 15;
        $m->CharSet = PHPMailer::CHARSET_UTF8;

        // MAIL_FROM may be just a display name ("Mïam Admin"); then send from the SMTP account.
        [$fromName, $fromAddress] = self::parseFrom((string) $mail['from'], $smtp['user']);
        $m->setFrom($fromAddress, $fromName);

        $m->addAddress($to);
        $m->Subject = $subject;
        $m->isHTML(true);
        $m->Body = $html;
        $m->AltBody = $text;
        $m->send();
    }

    /** @return array{0: string, 1: string} display name, address */
    private static function parseFrom(string $from, string $smtpUser): array
    {
        if (preg_match('/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/', $from, $m)) return [trim($m[1]), trim($m[2])];
        if (str_contains($from, '@')) return ['', trim($from)];
        return [trim($from), $smtpUser];
    }
}
