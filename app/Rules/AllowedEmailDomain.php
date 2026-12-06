<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Support\Str;

/**
 * Registration is limited to these mail providers.
 * Exact match on the part after "@" — subdomains and suffix tricks are rejected.
 */
class AllowedEmailDomain implements ValidationRule
{
    public const DOMAINS = ['mail.ru', 'inbox.ru'];

    public const MESSAGE = 'Регистрация доступна только с почтой @mail.ru или @inbox.ru.';

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! self::allows((string) $value)) {
            $fail(self::MESSAGE);
        }
    }

    public static function allows(string $email): bool
    {
        $domain = Str::lower(Str::after(trim($email), '@'));

        return in_array($domain, self::DOMAINS, true);
    }
}
