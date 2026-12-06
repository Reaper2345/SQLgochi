<?php

namespace App\Services;

use App\Models\AppNotification;
use App\Jobs\SendPushNotification;

class NotificationService
{
    public function push(int $userId, string $type, string $title, string $message): AppNotification
    {
        $notification = AppNotification::create([
            'user_id' => $userId,
            'type' => $type,
            'title' => $title,
            'message' => $message,
        ]);

        SendPushNotification::dispatch($notification->id);

        return $notification;
    }

    public function unreadCount(int $userId): int
    {
        return AppNotification::where('user_id', $userId)->unread()->count();
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function latest(int $userId, int $limit = 10): array
    {
        return AppNotification::where('user_id', $userId)
            ->orderByDesc('id')
            ->limit($limit)
            ->get()
            ->map(fn (AppNotification $notification): array => [
                'id' => $notification->id,
                'type' => $notification->type,
                'title' => $notification->title,
                'message' => $notification->message,
                'is_read' => $notification->read_at !== null,
                'created_at' => $notification->created_at?->toIso8601String(),
            ])
            ->all();
    }

    public function markAllRead(int $userId): void
    {
        AppNotification::where('user_id', $userId)->unread()->update(['read_at' => now()]);
    }

    public function markRead(int $userId, int $notificationId): void
    {
        AppNotification::where('user_id', $userId)
            ->whereKey($notificationId)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);
    }
}
