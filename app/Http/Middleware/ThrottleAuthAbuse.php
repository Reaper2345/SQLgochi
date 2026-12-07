<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Symfony\Component\HttpFoundation\Response;

/**
 * Small abuse guard for the two auth endpoints Fortify does not throttle
 * out of the box: registration and password-reset requests.
 */
class ThrottleAuthAbuse
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->isMethod('post')) {
            return $next($request);
        }

        $key = null;
        $max = 0;
        $decay = 0;

        if ($request->routeIs('login.store')) {
            $key = 'auth-login:'.sha1(
                mb_strtolower(trim((string) $request->input('email'))).'|'.$request->ip(),
            );
            $max = 10;
            $decay = 300;
        } elseif ($request->routeIs('register.store')) {
            $key = 'auth-register:'.$request->ip();
            $max = 10;
            $decay = 3600;
        } elseif ($request->routeIs('password.email')) {
            $key = 'auth-password-email:'.sha1(
                mb_strtolower((string) $request->input('email')).'|'.$request->ip(),
            );
            $max = 5;
            $decay = 900;
        }

        if ($key !== null) {
            if (RateLimiter::tooManyAttempts($key, $max)) {
                abort(429, 'Слишком много попыток. Попробуйте позже.');
            }

            RateLimiter::hit($key, $decay);
        }

        return $next($request);
    }
}
