<?php

declare(strict_types=1);

namespace Miam\Constants;

final class Auth
{
    public const OTP_SIGNUP = 'signup';
    public const OTP_LOGIN = 'login';

    public const AUDIT_SIGNUP = 'auth.signup';
    public const AUDIT_LOGIN = 'auth.login';
    public const AUDIT_LOGOUT = 'auth.logout';
    public const AUDIT_ROLE_CHANGE = 'access.role_change';
    public const AUDIT_CONTENT_UPDATE = 'content.update';
    public const AUDIT_CONTENT_RESTORE = 'content.restore';
    public const AUDIT_IMAGE_UPLOAD = 'content.image_upload';
}
