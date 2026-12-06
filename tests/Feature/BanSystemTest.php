<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class BanSystemTest extends TestCase
{
    use DatabaseTransactions;

    private function user(bool $banned = false, ?string $reason = null): User
    {
        $user = User::create([
            'name' => 'Ban '.uniqid(),
            'email' => 'ban.'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
        ]);

        $user->forceFill([
            'email_verified_at' => now(),
            'is_banned' => $banned,
            'ban_reason' => $reason,
        ])->save();

        return $user;
    }

    private function admin(): User
    {
        $admin = $this->user();
        $admin->forceFill(['role' => 'admin'])->save();

        return $admin;
    }

    public function test_banned_user_is_redirected_to_the_ban_screen(): void
    {
        $user = $this->user(true, 'Перекачка денег между аккаунтами');

        $this->actingAs($user)->get('/dashboard')->assertRedirect('/banned');
        $this->actingAs($user)->get('/orders')->assertRedirect('/banned');
    }

    public function test_ban_screen_shows_reason_and_support_contact(): void
    {
        $user = $this->user(true, 'Мультиаккаунт');

        $this->actingAs($user)
            ->get('/banned')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Banned')
                ->where('reason', 'Мультиаккаунт')
                ->where('contact.label', '@XIVIVIDE_PromptEngineering')
                ->where('contact.url', 'https://t.me/XIVIVIDE_PromptEngineering'));
    }

    public function test_banned_user_cannot_log_in(): void
    {
        $user = $this->user(true, 'Боты и автоматизация');

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'password123',
        ])->assertSessionHasErrors('email');

        $this->assertGuest();
    }

    public function test_normal_user_is_not_banned_and_keeps_access(): void
    {
        $user = $this->user();

        $this->actingAs($user)->get('/dashboard')->assertOk();
        $this->actingAs($user)->get('/rules')->assertOk();

        $this->assertFalse((bool) $user->fresh()->is_banned);
    }

    public function test_admin_dashboard_exposes_ban_reason_and_history(): void
    {
        $admin = $this->admin();
        $target = $this->user();

        $this->actingAs($admin)->post("/admin/users/{$target->id}/ban", ['reason' => 'Мультиаккаунт']);

        $this->actingAs($admin)
            ->get('/admin')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Admin/Dashboard')
                ->where('users.data', function ($rows) use ($target): bool {
                    $row = collect($rows)->firstWhere('id', $target->id);

                    return $row !== null
                        && $row['ban_reason'] === 'Мультиаккаунт'
                        && count($row['ban_logs']) === 1
                        && str_contains($row['ban_logs'][0]['description'], 'Мультиаккаунт');
                }));
    }

    public function test_admin_cannot_ban_without_a_reason(): void
    {
        $admin = $this->admin();
        $target = $this->user();

        $this->actingAs($admin)
            ->post("/admin/users/{$target->id}/ban", [])
            ->assertSessionHas('error');

        $this->assertFalse((bool) $target->fresh()->is_banned);
        $this->assertNull($target->fresh()->ban_reason);
    }

    public function test_admin_ban_sets_reason_and_unban_clears_it(): void
    {
        $admin = $this->admin();
        $target = $this->user();

        $this->actingAs($admin)
            ->post("/admin/users/{$target->id}/ban", ['reason' => 'Продажа аккаунта'])
            ->assertSessionHasNoErrors();

        $target->refresh();
        $this->assertTrue((bool) $target->is_banned);
        $this->assertSame('Продажа аккаунта', $target->ban_reason);

        $this->actingAs($admin)
            ->post("/admin/users/{$target->id}/ban", [])
            ->assertSessionHasNoErrors();

        $target->refresh();
        $this->assertFalse((bool) $target->is_banned);
        $this->assertNull($target->ban_reason);
    }

    public function test_admin_cannot_ban_another_admin_or_self(): void
    {
        $admin = $this->admin();
        $otherAdmin = $this->admin();

        $this->actingAs($admin)
            ->post("/admin/users/{$admin->id}/ban", ['reason' => 'шутка'])
            ->assertSessionHas('error');

        $this->actingAs($admin)
            ->post("/admin/users/{$otherAdmin->id}/ban", ['reason' => 'шутка'])
            ->assertSessionHas('error');

        $this->assertFalse((bool) $admin->fresh()->is_banned);
        $this->assertFalse((bool) $otherAdmin->fresh()->is_banned);
    }
}
