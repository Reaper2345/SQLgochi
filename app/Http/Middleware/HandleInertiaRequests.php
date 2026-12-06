<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'auth' => [
                'user' => fn () => $request->user() === null ? null : [
                    ...$request->user()->only([
                    'id',
                    'name',
                    'email',
                    'role',
                    'balance',
                    'avatar_path',
                    'bio',
                    'email_verified_at',
                    ]),
                    'unread_notifications' => app(\App\Services\NotificationService::class)->unreadCount($request->user()->id),
                ],
            ],
            'timezone' => config('app.timezone'),
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ];
    }
}
