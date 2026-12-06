<?php

namespace Tests\Feature;

use App\Models\AppNotification;
use App\Models\PushSubscription;
use App\Models\User;
use App\Services\PushService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class PushSubscriptionTest extends TestCase
{
    use DatabaseTransactions;

    private function user(): User
    {
        $user = User::create([
            'name' => 'Push '.uniqid(),
            'email' => 'push.'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    private function enablePush(): void
    {
        Config::set('webpush.enabled', true);
        Config::set('webpush.vapid.public_key', 'test-public-key');
        Config::set('webpush.vapid.private_key', 'test-private-key');
    }

    public function test_subscribe_is_rejected_when_push_is_not_configured(): void
    {
        $this->actingAs($this->user())
            ->post('/push/subscribe', [
                'endpoint' => 'https://push.example.test/abc',
                'public_key' => 'pk',
                'auth_token' => 'auth',
            ])
            ->assertStatus(409);

        $this->assertSame(0, PushSubscription::count());
    }

    public function test_subscription_is_stored_and_updated_once(): void
    {
        $this->enablePush();
        $user = $this->user();

        $payload = [
            'endpoint' => 'https://push.example.test/abc',
            'public_key' => 'pk-1',
            'auth_token' => 'auth-1',
        ];

        $this->actingAs($user)->post('/push/subscribe', $payload)->assertSessionHasNoErrors();
        $this->actingAs($user)->post('/push/subscribe', $payload)->assertSessionHasNoErrors();

        $this->assertSame(1, PushSubscription::where('user_id', $user->id)->count());

        $subscription = PushSubscription::first();
        $this->assertSame('https://push.example.test/abc', $subscription->endpoint);
        $this->assertSame('aesgcm', $subscription->content_encoding);
    }

    public function test_unsubscribe_removes_subscription(): void
    {
        $this->enablePush();
        $user = $this->user();

        PushSubscription::create([
            'user_id' => $user->id,
            'endpoint' => 'https://push.example.test/abc',
            'public_key' => 'pk',
            'auth_token' => 'auth',
        ]);

        $this->actingAs($user)
            ->post('/push/unsubscribe', ['endpoint' => 'https://push.example.test/abc'])
            ->assertSessionHasNoErrors();

        $this->assertSame(0, PushSubscription::where('user_id', $user->id)->count());
    }

    public function test_sending_without_library_degrades_gracefully(): void
    {
        $this->enablePush();
        $user = $this->user();

        $notification = AppNotification::create([
            'user_id' => $user->id,
            'type' => 'info',
            'title' => 'Тест',
            'message' => 'Проверка мягкой деградации.',
        ]);

        $sent = app(PushService::class)->sendForNotification($notification);

        $this->assertSame(0, $sent);
    }
}
