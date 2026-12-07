<?php

namespace App\Services;

use App\Models\AppNotification;
use App\Models\PushSubscription;
use Illuminate\Support\Facades\Log;

/**
 * Отправка Web Push. Требует пакет minishlink/web-push и VAPID-ключи в .env.
 * Если чего-то нет — мягко деградирует до внутренних уведомлений.
 */
class PushService
{
    /** Настроен ли push (ключи и флаг) — можно подписываться. */
    public function configured(): bool
    {
        return (bool) config('webpush.enabled')
            && filled(config('webpush.vapid.public_key'))
            && filled(config('webpush.vapid.private_key'));
    }

    /** Можно ли реально отправлять (нужна ещё библиотека). */
    public function enabled(): bool
    {
        return $this->configured() && class_exists(\Minishlink\WebPush\WebPush::class);
    }

    public function publicKey(): ?string
    {
        return $this->configured() ? (string) config('webpush.vapid.public_key') : null;
    }

    public function sendForNotification(AppNotification $notification): int
    {
        if (! $this->enabled()) {
            return 0;
        }

        $subscriptions = PushSubscription::where('user_id', $notification->user_id)->get();

        if ($subscriptions->isEmpty()) {
            return 0;
        }

        try {
            $webPush = new \Minishlink\WebPush\WebPush([
                'VAPID' => [
                    'subject' => (string) config('webpush.vapid.subject'),
                    'publicKey' => (string) config('webpush.vapid.public_key'),
                    'privateKey' => (string) config('webpush.vapid.private_key'),
                ],
            ]);

            $url = match ($notification->type) {
                'competitive_order', 'daily_order' => '/orders',
                'auction_outbid', 'auction_won', 'auction_sold' => '/auction',
                default => '/dashboard',
            };

            $payload = json_encode([
                'title' => $notification->title,
                'body' => $notification->message,
                'url' => $url,
                'tag' => 'sqlgochi-'.$notification->id,
            ], JSON_UNESCAPED_UNICODE);

            foreach ($subscriptions as $subscription) {
                $webPush->queueNotification(
                    \Minishlink\WebPush\Subscription::create([
                        'endpoint' => $subscription->endpoint,
                        'publicKey' => $subscription->public_key,
                        'authToken' => $subscription->auth_token,
                        'contentEncoding' => $subscription->content_encoding,
                    ]),
                    $payload,
                );
            }

            $sent = 0;

            foreach ($webPush->flush() as $report) {
                if ($report->isSuccess()) {
                    $sent++;

                    continue;
                }

                if ($report->isSubscriptionExpired()) {
                    PushSubscription::where('endpoint', $report->getEndpoint())->delete();
                }
            }

            return $sent;
        } catch (\Throwable $exception) {
            Log::warning('Web push failed', ['reason' => $exception->getMessage()]);

            return 0;
        }
    }
}
