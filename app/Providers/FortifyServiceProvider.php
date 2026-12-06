<?php

namespace App\Providers;

use App\Actions\Fortify\CreateNewUser;
use App\Actions\Fortify\ResetUserPassword;
use App\Http\Responses\LoginResponse;
use App\Http\Responses\RegisterResponse;
use App\Models\User;
use App\Services\EmailVerificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\ServiceProvider;
use Inertia\Inertia;
use Laravel\Fortify\Contracts\LoginResponse as LoginResponseContract;
use Laravel\Fortify\Contracts\RegisterResponse as RegisterResponseContract;
use Laravel\Fortify\Contracts\ResetsUserPasswords;
use Laravel\Fortify\Fortify;

class FortifyServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(LoginResponseContract::class, LoginResponse::class);
        $this->app->singleton(RegisterResponseContract::class, RegisterResponse::class);
        $this->app->singleton(ResetsUserPasswords::class, ResetUserPassword::class);
    }

    public function boot(): void
    {
        Fortify::loginView(fn () => Inertia::render('Auth/Login', [
            'status' => session('status'),
            'demo' => app()->environment('local')
                ? ['email' => 'admin@example.com', 'password' => 'password']
                : null,
        ]));

        Fortify::registerView(fn () => Inertia::render('Auth/Register'));

        Fortify::authenticateUsing(function (Request $request): ?User {
            $user = User::where('email', Str::lower(trim((string) $request->input('email'))))->first();

            if ($user === null || ! Hash::check((string) $request->input('password'), $user->password)) {
                return null;
            }

            if ($user->is_banned) {
                throw ValidationException::withMessages([
                    'email' => 'Аккаунт заблокирован. Причина: '.($user->ban_reason ?: 'не указана').'. Поддержка: @XIVIVIDE_PromptEngineering',
                ]);
            }

            return $user;
        });

        Fortify::requestPasswordResetLinkView(fn () => Inertia::render('Auth/ForgotPassword', [
            'status' => session('status'),
        ]));

        Fortify::resetPasswordView(fn (Request $request) => Inertia::render('Auth/ResetPassword', [
            'token' => (string) $request->route('token'),
            'email' => (string) $request->input('email'),
            'status' => session('status'),
        ]));

        Fortify::createUsersUsing(CreateNewUser::class);

        // After registration the player goes straight to the code screen.
        Fortify::redirects('register', '/email/verify');

        Fortify::verifyEmailView(function () {
            $user = auth()->user();
            $codes = app(EmailVerificationService::class);

            return Inertia::render('Auth/VerifyEmail', [
                'status' => session('status'),
                'email' => $user?->email,
                'localCode' => app()->environment('local') ? $user?->verification_code : null,
                'resendIn' => $user !== null ? $codes->secondsUntilResend($user) : 0,
            ]);
        });
    }
}
