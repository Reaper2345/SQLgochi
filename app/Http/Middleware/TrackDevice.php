<?php

namespace App\Http\Middleware;

use App\Services\DeviceService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class TrackDevice
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user() !== null) {
            app(DeviceService::class)->track($request->user(), $request);
        }

        return $next($request);
    }
}
