<?php

namespace App\Http\Controllers;

use App\Rules\AllowedEmailDomain;
use App\Services\EmailVerificationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class EmailVerificationController extends Controller
{
    /**
     * Confirms the 6-digit code and verifies the account.
     */
    public function verify(Request $request, EmailVerificationService $codes): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['required', 'digits:6'],
        ], [
            'code.required' => 'Введите код из письма.',
            'code.digits' => 'Код состоит из шести цифр.',
        ]);

        $user = $request->user();

        if ($user === null) {
            return redirect()->route('login');
        }

        if ($user->hasVerifiedEmail()) {
            return redirect()->route('dashboard')->with('success', 'Почта уже подтверждена.');
        }

        if (! $codes->verify($user, $data['code'])) {
            throw ValidationException::withMessages([
                'code' => 'Неверный код. Проверьте письмо и попробуйте снова.',
            ]);
        }

        return redirect()
            ->route('dashboard')
            ->with('success', 'Почта подтверждена. Добро пожаловать на биржу!');
    }

    /**
     * Sends a new code, respecting the 60-second cooldown.
     */
    public function resend(Request $request, EmailVerificationService $codes): RedirectResponse
    {
        $user = $request->user();

        if ($user === null) {
            return redirect()->route('login');
        }

        if ($user->hasVerifiedEmail()) {
            return redirect()->route('dashboard')->with('success', 'Почта уже подтверждена.');
        }

        if (! AllowedEmailDomain::allows((string) $user->email)) {
            $support = (string) config('mail.from.address', 'support@sqlgochi.local');

            Log::warning('Resend blocked for disallowed domain', [
                'user_id' => $user->id,
                'email' => $user->email,
            ]);

            return redirect()
                ->route('verification.notice')
                ->withErrors([
                    'code' => "Ваш адрес электронной почты не входит в список поддерживаемых (@mail.ru, @inbox.ru). "
                        ."Запросить новый код нельзя. Обратитесь в поддержку: {$support}.",
                ]);
        }

        $wait = $codes->secondsUntilResend($user);

        if ($wait > 0) {
            return back()->with('error', "Новый код можно отправить через {$wait} с.");
        }

        $codes->issue($user);

        return back()->with('success', 'Код отправлен на '.$user->email.'.');
    }
}
