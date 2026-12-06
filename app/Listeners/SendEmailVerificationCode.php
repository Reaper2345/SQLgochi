<?php

namespace App\Listeners;

use App\Models\User;
use App\Services\EmailVerificationService;
use Laravel\Fortify\Events\Registered;

class SendEmailVerificationCode
{
    public function __construct(private readonly EmailVerificationService $codes) {}

    public function handle(Registered $event): void
    {
        if ($event->user instanceof User) {
            $this->codes->issue($event->user);
        }
    }
}
