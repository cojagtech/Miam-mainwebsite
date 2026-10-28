<?php
// A small subset of Joi, enough for this API's request bodies, params and queries.
// Same behaviour the Node validators relied on: strings are converted (trim, lowercase) before
// rules run, objects reject unknown keys, every field is checked (no abort on first error), and
// messages follow Joi's wording so the admin UI shows the same texts. Custom messages are keyed
// by Joi's error codes (e.g. 'string.email', 'any.required').
//
//   $schema = Schema::object([
//       'email' => Schema::string()->trim()->lowercase()->max(254)->email()->required(),
//   ]);
//   [$value, $errors] = $schema->validate($input);   // $errors: [['path' => [...], 'message' => '...']]

declare(strict_types=1);

namespace Miam\Validation;

final class Schema
{
    private const MISSING = "\0missing";

    private bool $required = false;
    private bool $trim = false;
    private bool $lowercase = false;
    /** @var list<array{0: string, 1: mixed}> rule name, argument — run in the order added */
    private array $rules = [];
    /** @var array<string, string> */
    private array $messages = [];
    /** @var array<string, Schema> */
    private array $keys = [];
    private ?array $patternKeys = null; // [regex, Schema]
    /** @var list<string> */
    private array $alternatives = [];

    private function __construct(private readonly string $type)
    {
    }

    public static function string(): self { return new self('string'); }

    /** @param array<string, Schema> $keys */
    public static function object(array $keys = []): self
    {
        $s = new self('object');
        $s->keys = $keys;
        return $s;
    }

    // A value that may be a string or an object (no further checks), like Joi.alternatives(string, object).
    public static function stringOrObject(): self
    {
        $s = new self('alternatives');
        $s->alternatives = ['string', 'object'];
        return $s;
    }

    public function required(): self { $c = clone $this; $c->required = true; return $c; }
    public function trim(): self { $c = clone $this; $c->trim = true; return $c; }
    public function lowercase(): self { $c = clone $this; $c->lowercase = true; return $c; }
    public function min(int $n): self { return $this->rule('min', $n); }
    public function max(int $n): self { return $this->rule('max', $n); }
    public function length(int $n): self { return $this->rule('length', $n); }
    public function pattern(string $regex): self { return $this->rule('pattern', $regex); }
    public function email(): self { return $this->rule('email', null); }
    public function hex(): self { return $this->rule('hex', null); }
    // Any RFC 4122 UUID, or only one version (Joi's guid({ version: "uuidv4" }) → guid(4)).
    public function guid(?int $version = null): self { return $this->rule('guid', $version); }
    /** @param list<string> $values */
    public function valid(array $values): self { return $this->rule('valid', $values); }

    // Object keys matching $regex are validated with $schema (Joi's object().pattern()).
    public function patternKeys(string $regex, Schema $schema): self
    {
        $c = clone $this;
        $c->patternKeys = [$regex, $schema];
        return $c;
    }

    /** @param array<string, string> $messages Joi error code => message */
    public function messages(array $messages): self
    {
        $c = clone $this;
        $c->messages = $messages + $c->messages;
        return $c;
    }

    private function rule(string $name, mixed $arg): self
    {
        $c = clone $this;
        $c->rules[] = [$name, $arg];
        return $c;
    }

    /**
     * @param list<string|int> $path
     * @return array{0: mixed, 1: list<array{path: list<string|int>, message: string}>}
     */
    public function validate(mixed $value, array $path = []): array
    {
        return $this->check($value, $path);
    }

    private function check(mixed $value, array $path): array
    {
        $label = $path ? implode('.', $path) : 'value';

        if ($value === self::MISSING) {
            return $this->required ? [null, [$this->error('any.required', $label, $path)]] : [null, []];
        }

        return match ($this->type) {
            'string' => $this->checkString($value, $label, $path),
            'object' => $this->checkObject($value, $label, $path),
            'alternatives' => (is_string($value) || $value instanceof \stdClass)
                ? [$value, []]
                : [$value, [$this->error('alternatives.types', $label, $path, ['types' => implode(', ', $this->alternatives)])]],
        };
    }

    private function checkString(mixed $value, string $label, array $path): array
    {
        if (!is_string($value)) return [$value, [$this->error('string.base', $label, $path)]];
        if ($this->trim) $value = trim($value);
        if ($this->lowercase) $value = mb_strtolower($value);
        if ($value === '') return [$value, [$this->error('string.empty', $label, $path)]];

        foreach ($this->rules as [$rule, $arg]) {
            $failed = match ($rule) {
                'min' => mb_strlen($value) < $arg ? ['string.min', ['limit' => $arg]] : null,
                'max' => mb_strlen($value) > $arg ? ['string.max', ['limit' => $arg]] : null,
                'length' => mb_strlen($value) !== $arg ? ['string.length', ['limit' => $arg]] : null,
                'pattern' => !preg_match($arg, $value) ? ['string.pattern.base', ['regex' => $arg, 'value' => $value]] : null,
                'email' => !self::isEmail($value) ? ['string.email', []] : null,
                'hex' => !ctype_xdigit($value) ? ['string.hex', []] : null,
                'guid' => !preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-' . ($arg ?? '[1-8]') . '[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i', $value) ? ['string.guid', []] : null,
                'valid' => !in_array($value, $arg, true) ? ['any.only', ['valids' => implode(', ', $arg)]] : null,
            };
            if ($failed) return [$value, [$this->error($failed[0], $label, $path, $failed[1])]];
        }
        return [$value, []];
    }

    private function checkObject(mixed $value, string $label, array $path): array
    {
        if (!$value instanceof \stdClass) return [$value, [$this->error('object.base', $label, $path)]];

        $input = get_object_vars($value);
        $out = [];
        $errors = [];

        foreach ($this->keys as $key => $schema) {
            [$v, $e] = $schema->check(array_key_exists($key, $input) ? $input[$key] : self::MISSING, [...$path, $key]);
            if (array_key_exists($key, $input) || $v !== null) $out[$key] = $v;
            array_push($errors, ...$e);
        }
        foreach ($input as $key => $v) {
            if (isset($this->keys[$key])) continue;
            $key = (string) $key;
            if ($this->patternKeys && preg_match($this->patternKeys[0], $key)) {
                [$cv, $e] = $this->patternKeys[1]->check($v, [...$path, $key]);
                $out[$key] = $cv;
                array_push($errors, ...$e);
            } else {
                $errors[] = $this->error('object.unknown', implode('.', [...$path, $key]), [...$path, $key]);
            }
        }

        if (!$errors) {
            foreach ($this->rules as [$rule, $arg]) {
                $n = count($input);
                if ($rule === 'min' && $n < $arg) $errors[] = $this->error('object.min', $label, $path, ['limit' => $arg]);
                if ($rule === 'max' && $n > $arg) $errors[] = $this->error('object.max', $label, $path, ['limit' => $arg]);
            }
        }
        return [$out, $errors];
    }

    // Joi's email() with { tlds: { allow: false } }: one @, a local part, and a domain with at
    // least two labels (letters, digits, hyphens; no leading/trailing hyphen).
    private static function isEmail(string $value): bool
    {
        if (strlen($value) > 254 || substr_count($value, '@') !== 1) return false;
        [$local, $domain] = explode('@', $value);
        if ($local === '' || strlen($local) > 64 || !preg_match("/^[\p{L}\p{N}!#$%&'*+\/=?^_`{|}~-]+(\.[\p{L}\p{N}!#$%&'*+\/=?^_`{|}~-]+)*$/u", $local)) return false;
        $labels = explode('.', $domain);
        if (count($labels) < 2) return false;
        foreach ($labels as $l) {
            if (!preg_match('/^[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?$/u', $l)) return false;
        }
        return true;
    }

    private function error(string $code, string $label, array $path, array $ctx = []): array
    {
        $template = $this->messages[$code] ?? match ($code) {
            'any.required' => '"{label}" is required',
            'string.base' => '"{label}" must be a string',
            'string.empty' => '"{label}" is not allowed to be empty',
            'string.min' => '"{label}" length must be at least {limit} characters long',
            'string.max' => '"{label}" length must be less than or equal to {limit} characters long',
            'string.length' => '"{label}" length must be {limit} characters long',
            'string.pattern.base' => '"{label}" with value "{value}" fails to match the required pattern: {regex}',
            'string.email' => '"{label}" must be a valid email',
            'string.hex' => '"{label}" must only contain hexadecimal characters',
            'string.guid' => '"{label}" must be a valid GUID',
            'any.only' => '"{label}" must be one of [{valids}]',
            'object.base' => '"{label}" must be of type object',
            'object.unknown' => '"{label}" is not allowed',
            'object.min' => '"{label}" must have at least {limit} key' . (($ctx['limit'] ?? 1) === 1 ? '' : 's'),
            'object.max' => '"{label}" must have less than or equal to {limit} keys',
            'alternatives.types' => '"{label}" must be one of [{types}]',
            default => '"{label}" is invalid',
        };
        $replace = ['{label}' => $label];
        foreach ($ctx as $k => $v) $replace['{' . $k . '}'] = (string) $v;
        return ['path' => $path, 'message' => strtr($template, $replace)];
    }
}
