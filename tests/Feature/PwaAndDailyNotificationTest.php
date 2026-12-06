<?php

namespace Tests\Feature;

use App\Models\AppNotification;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class PwaAndDailyNotificationTest extends TestCase
{
    use DatabaseTransactions;

    private function user(): User
    {
        $user = User::create([
            'name' => 'Pwa '.uniqid(),
            'email' => 'pwa.'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    public function test_pwa_assets_exist_and_are_valid(): void
    {
        // Статику отдаёт веб-сервер мимо Laravel, поэтому проверяем файлы напрямую.
        $manifestPath = public_path('manifest.webmanifest');
        $this->assertFileExists($manifestPath);

        $manifest = json_decode((string) file_get_contents($manifestPath), true);
        $this->assertIsArray($manifest);
        $this->assertSame('SQLgochi', $manifest['short_name']);
        $this->assertNotEmpty($manifest['icons']);

        $this->assertStringContainsString('service worker', (string) file_get_contents(public_path('sw.js')));
        $this->assertStringContainsString('Питомец ждёт сети', (string) file_get_contents(public_path('offline.html')));
        $this->assertFileExists(public_path('icons/icon.svg'));
    }

    public function test_daily_order_notification_is_sent_once_per_day(): void
    {
        $user = $this->user();

        $this->actingAs($user)->get('/dashboard')->assertOk();
        $this->actingAs($user)->get('/dashboard')->assertOk();

        $notifications = AppNotification::where('user_id', $user->id)
            ->where('type', 'daily_order')
            ->whereDate('created_at', today())
            ->count();

        $this->assertSame(1, $notifications);
    }
}
