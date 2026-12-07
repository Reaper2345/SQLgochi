<?php

namespace App\Providers;

use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        $forceHttps = filter_var(env('FORCE_HTTPS', true), FILTER_VALIDATE_BOOL);

        if (config('app.env') === 'production' && $forceHttps) {
            URL::forceScheme('https');
        }
    }
}
