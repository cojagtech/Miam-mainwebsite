<?php
// Same texts as backend-node/src/constants/messages.js — the admin UI shows them as-is.

declare(strict_types=1);

namespace Miam\Constants;

final class Messages
{
    public const OK = 'OK';
    public const VALIDATION_FAILED = 'Validation failed';
    public const ROUTE_NOT_FOUND = 'Route not found';
    public const INVALID_JSON = 'Request body is not valid JSON';
    public const BODY_TOO_LARGE = 'Request body is too large';
    public const ORIGIN_NOT_ALLOWED = 'Request origin is not allowed';
    public const TOO_MANY_REQUESTS = 'Too many requests. Please try again later.';
    public const SERVER_ERROR = 'Something went wrong. Please try again.';
    public const DB_UNAVAILABLE = 'The database is not reachable right now. Please try again in a moment.';

    public const USER_EXISTS = 'User already exists';
    public const USER_NOT_FOUND = 'No account found for this email';
    public const SIGNUP_NOT_ALLOWED = 'This email is not allowed to sign up';
    public const OTP_SENT = 'A verification code has been sent to your email';
    public const OTP_EXPIRED = 'Code expired or not requested. Please request a new code.';
    public const OTP_TOO_MANY_ATTEMPTS = 'Too many incorrect attempts. Please request a new code.';
    public const MAIL_FAILED = 'Could not send the email. Please try again in a moment.';
    public const SIGNUP_SUCCESS = 'Account created';
    public const LOGIN_SUCCESS = 'Logged in';
    public const LOGOUT_SUCCESS = 'Logged out';
    public const AUTH_REQUIRED = 'Please log in';
    public const SESSION_EXPIRED = 'Your session has ended. Please log in again with a new code.';
    public const SIGNUP_PENDING = 'Account created. The super admin has to approve it before you can log in.';
    public const ACCESS_PENDING = 'Your account is waiting for approval by the super admin.';
    public const FORBIDDEN = "You don't have permission to do this";

    public const ROLE_UPDATED = 'Role updated';
    public const ACCOUNT_NOT_FOUND = 'Account not found';
    public const CANNOT_CHANGE_SUPER_ADMIN = "The super admin's role can't be changed here";

    public const SECTION_NOT_FOUND = "This section doesn't exist";
    public const CONTENT_CONFLICT = 'Someone else changed this section since you opened it. Reload to see the latest version, then make your change again.';
    public const CONTENT_SAVED = "Changes saved — they're live on the website";
    public const CONTENT_UNCHANGED = 'Nothing changed — the values are the same as on the website';
    public const CONTENT_RESTORED = "Earlier version restored — it's live on the website";
    public const CONTENT_STRUCTURE_CHANGED = "The save was stopped because it would have damaged the section's structure. Nothing was changed.";
    public const BACKUP_FAILED = "Couldn't store a backup of the current version, so nothing was saved. Please try again.";
    public const VERSION_NOT_FOUND = "That version doesn't exist (it may have been cleaned up)";

    public const IMAGE_UPLOADED = 'Image uploaded';
    public const IMAGE_MISSING = 'Choose an image to upload';
    public const IMAGE_INVALID = 'Only JPG, PNG, WebP or GIF images can be uploaded';
    public const IMAGE_UPLOAD_INCOMPLETE = 'The upload did not finish. Please try again.';
}
