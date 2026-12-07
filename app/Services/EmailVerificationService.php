<?php

namespace App\Services;

use App\Mail\EmailVerificationCode;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class EmailVerificationService
{
    public const COOLDOWN_SECONDS = 60;

    private const CACHE_PREFIX = 'email-verification-code-sent:';

    private const ATTEMPTS_PREFIX = 'email-verification-attempts:';

    public const MAX_ATTEMPTS = 5;

    /**
     * Generates a fresh 6-digit code, stores it on the user and mails it.
     * Mail failures never break registration.
     */
    public function issue(User $user): string
    {
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        $user->forceFill([
            'verification_code' => $code,
        ])->save();

        Cache::put(self::CACHE_PREFIX.$user->id, now()->timestamp, self::COOLDOWN_SECONDS);

        // A fresh code starts a fresh attempt window. Otherwise five old typos
        // would lock the account out of the newly issued code.
        Cache::forget(self::ATTEMPTS_PREFIX.$user->id);

        // Locally we never hit the SMTP server: the full HTML lands in the log,
        // which also keeps registration immune to mailbox rejections. Real
        // environments use the configured mailer (SMTP in production).
        $mailer = app()->environment('local') ? 'log' : config('mail.default');

        try {
            Mail::mailer($mailer)
                ->to($user->email)
                ->send(new EmailVerificationCode($code, $user->name));
        } catch (Throwable $exception) {
            Log::warning('Verification email could not be sent', [
                'user_id' => $user->id,
                'email' => $user->email,
                'reason' => $exception->getMessage(),
            ]);
        }

        return $code;
    }

    /**
     * Checks the submitted code and marks the email as verified.
     */
    public function verify(User $user, string $code): bool
    {
        if ($user->hasVerifiedEmail()) {
            return true;
        }

        $attemptsKey = self::ATTEMPTS_PREFIX.$user->id;

        if ((int) Cache::get($attemptsKey, 0) >= self::MAX_ATTEMPTS) {
            return false;
        }

        $stored = (string) $user->verification_code;

        if ($stored === '' || ! hash_equals($stored, $code)) {
            Cache::put($attemptsKey, (int) Cache::get($attemptsKey, 0) + 1, 900);

            return false;
        }

        $user->forceFill([
            'email_verified_at' => now(),
            'verification_code' => null,
        ])->save();

        Cache::forget(self::CACHE_PREFIX.$user->id);
        Cache::forget($attemptsKey);

        return true;
    }

    public function secondsUntilResend(User $user): int
    {
        $sentAt = Cache::get(self::CACHE_PREFIX.$user->id);

        if ($sentAt === null) {
            return 0;
        }

        return max(0, self::COOLDOWN_SECONDS - (now()->timestamp - (int) $sentAt));
    }
}
