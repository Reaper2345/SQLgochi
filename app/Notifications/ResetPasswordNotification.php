<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class ResetPasswordNotification extends Notification
{
    use Queueable;

    public function __construct(public string $token) {}

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $url = url(route('password.reset', [
            'token' => $this->token,
            'email' => $notifiable->getEmailForPasswordReset(),
        ], false));

        return (new MailMessage)
            ->subject('Сброс пароля SQLgochi')
            ->greeting('Сброс пароля')
            ->line('Вы запросили сброс пароля для аккаунта на бирже SQLgochi.')
            ->action('Задать новый пароль', $url)
            ->line('Ссылка действует 60 минут. Если вы не запрашивали сброс — просто проигнорируйте письмо.')
            ->salutation('SQLgochi · Биржа архитекторов');
    }
}
