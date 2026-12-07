<?php

namespace App\Services;

use App\Models\AppNotification;
use App\Models\User;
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

        SendPushNotification::dispatch($notification->id)->afterCommit();

        return $notification;
    }

    /**
     * Creates one notification per active verified player. Used for events
     * that concern the whole exchange, such as a new urgent order.
     */
    public function broadcast(string $type, string $title, string $message): int
    {
        $created = 0;

        User::query()
            ->where('is_banned', false)
            ->whereNotNull('email_verified_at')
            ->select('id')
            ->chunkById(200, function ($users) use ($type, $title, $message, &$created): void {
                foreach ($users as $user) {
                    $this->push((int) $user->id, $type, $title, $message);
                    $created++;
                }
            });

        return $created;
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
