<?php

/*
|--------------------------------------------------------------------------
| Web Push (VAPID)
|--------------------------------------------------------------------------
|
| Пустые ключи означают, что push отключён: приложение продолжает работать
| только с внутренними уведомлениями. Ключи генерируются на сервере один раз
| (web-push generate-vapid-keys) и кладутся в .env.
|
*/

return [
    'enabled' => (bool) env('WEBPUSH_ENABLED', false),

    'vapid' => [
        'subject' => env('WEBPUSH_SUBJECT', 'mailto:admin@example.com'),
        'public_key' => env('WEBPUSH_PUBLIC_KEY'),
        'private_key' => env('WEBPUSH_PRIVATE_KEY'),
    ],

    // Сколько последних непрочитанных уведомлений показывать в push.
    'max_preview' => (int) env('WEBPUSH_MAX_PREVIEW', 3),
];
