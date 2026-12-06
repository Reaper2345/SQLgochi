<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureNotBanned
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user !== null && $user->is_banned) {
            if ($request->routeIs('banned') || $request->routeIs('logout')) {
                return $next($request);
            }

            return redirect()->route('banned');
        }

        return $next($request);
    }
}
