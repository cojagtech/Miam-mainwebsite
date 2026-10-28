<?php

declare(strict_types=1);

namespace Miam;

// A missing or invalid setting in backend/.env. Requests get a 500 and the log names the setting.
final class ConfigException extends \RuntimeException
{
}
