<?php

namespace App\Http\Controllers;

use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Inertia\Inertia;
use Inertia\Response;
use Illuminate\Http\Request;
use Illuminate\Http\RedirectResponse;

class NotificationController extends Controller
{
    public function index(Request $request, NotificationService $notifications): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'notifications' => $notifications->latest($user->id, 10),
            'unread' => $notifications->unreadCount($user->id),
        ]);
    }

    public function page(Request $request, NotificationService $notifications): Response
    {
        $user = $request->user();

        return Inertia::render('Notifications', [
            'notifications' => $notifications->latest($user->id, 50),
            'unread' => $notifications->unreadCount($user->id),
        ]);
    }

    public function markAll(Request $request, NotificationService $notifications): RedirectResponse
    {
        $notifications->markAllRead($request->user()->id);

        return back()->with('success', 'Все уведомления прочитаны.');
    }

    public function markRead(Request $request, NotificationService $notifications, int $notification): RedirectResponse
    {
        $notifications->markRead($request->user()->id, $notification);

        return back();
    }
}
