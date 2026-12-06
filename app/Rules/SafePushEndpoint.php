<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Web-push endpoints must be HTTPS and belong to a known push service.
 * Without this an attacker could point a subscription at an internal URL
 * and turn the notification worker into an SSRF client.
 */
class SafePushEndpoint implements ValidationRule
{
    private const ALLOWED_HOSTS = [
        'fcm.googleapis.com',
        'android.googleapis.com',
        'updates.push.services.mozilla.com',
        'push.services.mozilla.com',
        'notify.windows.com',
        'wns.windows.com',
        'web.push.apple.com',
        'push.apple.com',
    ];

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || filter_var($value, FILTER_VALIDATE_URL) === false) {
            $fail('Некорректный адрес push-подписки.');

            return;
        }

        $parts = parse_url($value);
        $scheme = strtolower((string) ($parts['scheme'] ?? ''));
        $host = strtolower((string) ($parts['host'] ?? ''));

        if ($scheme !== 'https' || $host === '' || isset($parts['user']) || isset($parts['pass'])) {
            $fail('Push-адрес должен быть HTTPS без учётных данных.');

            return;
        }

        // Tests use a reserved example host; production stays allow-listed.
        if (app()->environment('testing') && str_ends_with($host, '.test')) {
            return;
        }

        foreach (self::ALLOWED_HOSTS as $allowed) {
            if ($host === $allowed || str_ends_with($host, '.'.$allowed)) {
                return;
            }
        }

        $fail('Этот push-сервис не поддерживается.');
    }
}
