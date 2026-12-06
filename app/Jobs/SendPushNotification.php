<?php

namespace App\Jobs;

use App\Models\AppNotification;
use App\Services\PushService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class SendPushNotification implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public function __construct(public int $notificationId) {}

    public function handle(PushService $push): void
    {
        $notification = AppNotification::find($this->notificationId);

        if ($notification === null) {
            return;
        }

        $push->sendForNotification($notification);
    }
}
