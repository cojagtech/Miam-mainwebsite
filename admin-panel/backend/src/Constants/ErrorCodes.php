<?php
// Machine-readable reasons sent in error `details.code`, for the frontend to branch on.

declare(strict_types=1);

namespace Miam\Constants;

final class ErrorCodes
{
    public const ACCESS_PENDING = 'ACCESS_PENDING';
    public const SESSION_ENDED = 'SESSION_ENDED';
}
