<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Defense-in-depth for admin-authored SVG skins. Only admins can submit SVG,
 * but a compromised admin account must not turn a skin into stored XSS for
 * every player wearing it.
 */
class SafeSvg implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if ($value === null || $value === '') {
            return;
        }

        if (! is_string($value)) {
            $fail('SVG должен быть строкой.');

            return;
        }

        if (preg_match('/<\s*(script|iframe|object|embed|foreignObject)\b/i', $value) === 1) {
            $fail('SVG содержит запрещённый активный элемент.');
        }

        if (preg_match('/\son[a-z]+\s*=/i', $value) === 1) {
            $fail('SVG содержит обработчик события.');
        }

        if (preg_match('/javascript\s*:/i', $value) === 1) {
            $fail('SVG содержит javascript-ссылку.');
        }

        if (preg_match('/data\s*:\s*text\/html/i', $value) === 1) {
            $fail('SVG содержит HTML data-URL.');
        }
    }
}
