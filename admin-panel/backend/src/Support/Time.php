<?php

declare(strict_types=1);

namespace Miam\Support;

final class Time
{
    // MySQL DATETIME(3) in UTC ("2026-10-24 09:35:29.123") → the ISO form JavaScript's Date
    // produces in JSON ("2026-10-24T09:35:29.123Z"), as the Node API returned. Null stays null.
    public static function iso(?string $datetime): ?string
    {
        if ($datetime === null || $datetime === '') return null;
        $dt = \DateTimeImmutable::createFromFormat('Y-m-d H:i:s.v', $datetime, new \DateTimeZone('UTC'))
            ?: \DateTimeImmutable::createFromFormat('Y-m-d H:i:s', $datetime, new \DateTimeZone('UTC'));
        return $dt ? $dt->format('Y-m-d\TH:i:s.v\Z') : $datetime;
    }
}
