<?php

use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\EnsureNotBanned;
use App\Http\Middleware\IsAdmin;
use App\Http\Middleware\SecurityHeaders;
use App\Http\Middleware\ThrottleAuthAbuse;
use App\Http\Middleware\TrackDevice;
use Illuminate\Auth\Middleware\EnsureEmailIsVerified;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->web(append: [
            HandleInertiaRequests::class,
            TrackDevice::class,
            EnsureNotBanned::class,
            ThrottleAuthAbuse::class,
            SecurityHeaders::class,
        ]);

        // Идентификатор устройства пишет JS, поэтому cookie не шифруем.
        $middleware->encryptCookies(except: ['sqlgochi_device']);

        $trustedProxies = array_values(array_filter(array_map('trim', explode(',', (string) env('TRUSTED_PROXIES', '')))));
        if ($trustedProxies !== []) {
            $middleware->trustProxies(at: $trustedProxies);
        }

        $middleware->alias([
            'verified' => EnsureEmailIsVerified::class,
            'admin' => IsAdmin::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })->create();
