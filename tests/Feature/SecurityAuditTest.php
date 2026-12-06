<?php

namespace Tests\Feature;

use App\Models\AuctionLot;
use App\Models\Order;
use App\Models\PetSkin;
use App\Models\User;
use App\Models\WheelPrize;
use App\Services\SkinWheelService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SecurityAuditTest extends TestCase
{
    use DatabaseTransactions;

    private function user(string $role = 'user'): User
    {
        $user = User::create([
            'name' => 'Audit '.uniqid(),
            'email' => 'audit.'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
            'role' => $role,
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    public function test_other_players_cannot_open_someone_elses_builder(): void
    {
        $owner = $this->user();
        $intruder = $this->user();

        $order = Order::create([
            'user_id' => $owner->id,
            'title' => 'Чужой заказ',
            'description' => 'Секретный бриф',
            'reward' => 1000,
            'target_schema' => ['tables' => []],
            'trap_blocks' => [],
            'status' => 'pending',
            'difficulty' => 'easy',
        ]);

        $this->actingAs($intruder)->get("/orders/{$order->id}/build")->assertForbidden();
        $this->actingAs($owner)->get("/orders/{$order->id}/build")->assertOk();
    }

    public function test_admin_cannot_complete_someone_elses_order_for_reward(): void
    {
        $owner = $this->user();
        $admin = $this->user('admin');

        $order = Order::create([
            'user_id' => $owner->id,
            'title' => 'Почти сдан',
            'description' => 'Готов к сдаче',
            'reward' => 1000,
            'target_schema' => ['tables' => []],
            'trap_blocks' => [],
            'status' => 'ready_for_queries',
            'difficulty' => 'easy',
            'sandbox_schema' => 'sandbox_user_'.$owner->id.'_999',
        ]);

        $this->actingAs($admin)->post("/orders/{$order->id}/complete")->assertForbidden();
    }

    public function test_private_push_endpoints_are_rejected(): void
    {
        config([
            'webpush.enabled' => true,
            'webpush.vapid.public_key' => 'pk',
            'webpush.vapid.private_key' => 'sk',
        ]);

        $this->actingAs($this->user())
            ->post('/push/subscribe', [
                'endpoint' => 'https://127.0.0.1/internal',
                'public_key' => 'pk',
                'auth_token' => 'auth',
            ])
            ->assertSessionHasErrors('endpoint');
    }

    public function test_email_verification_locks_after_five_wrong_codes(): void
    {
        $user = $this->user();
        $user->forceFill(['email_verified_at' => null, 'verification_code' => '123456'])->save();

        for ($i = 0; $i < 5; $i++) {
            $this->actingAs($user)
                ->post('/email/verify-code', ['code' => '000000'])
                ->assertSessionHasErrors('code');
        }

        $this->actingAs($user)
            ->post('/email/verify-code', ['code' => '123456'])
            ->assertSessionHasErrors('code');

        $this->assertNull($user->fresh()->email_verified_at);
    }

    public function test_admin_csv_export_neutralises_formulas(): void
    {
        $admin = $this->user('admin');
        $this->user()->forceFill(['name' => '=HYPERLINK("http://evil")'])->save();

        $response = $this->actingAs($admin)->get('/admin/export/users')->assertOk();
        $csv = $response->streamedContent();

        $this->assertStringContainsString("'=HYPERLINK", $csv);
        $this->assertStringNotContainsString(';=HYPERLINK', $csv);
    }

    public function test_skin_wheel_duplicate_refunds_exactly_the_spin_cost(): void
    {
        $user = $this->user();
        $user->forceFill(['balance' => 10000])->save();

        $skin = PetSkin::query()->where('is_admin_only', false)->firstOrFail();
        $user->skins()->attach($skin->id, ['is_equipped' => false]);

        WheelPrize::where('wheel_slug', 'skins')->delete();
        WheelPrize::create([
            'wheel_slug' => 'skins',
            'prize_type' => 'skin',
            'prize_id' => $skin->id,
            'weight' => 100,
            'is_active' => true,
        ]);

        $cost = app(SkinWheelService::class)->cost();
        app(SkinWheelService::class)->spin($user);

        $this->assertSame(10000.0, (float) $user->fresh()->balance);
    }

    public function test_admin_create_command_creates_verified_admin(): void
    {
        $email = 'new.admin.'.uniqid().'@example.com';

        $this->artisan('admin:create', [
            'email' => $email,
            '--name' => 'New Admin',
            '--password' => 'very-strong-password',
        ])->assertSuccessful();

        $user = User::where('email', $email)->firstOrFail();

        $this->assertSame('admin', $user->role);
        $this->assertNotNull($user->email_verified_at);
    }

    public function test_admin_svg_skins_reject_active_content(): void
    {
        $admin = $this->user('admin');

        $this->actingAs($admin)
            ->post('/admin/catalog/skins', [
                'name' => 'XSS test '.uniqid(),
                'type' => 'hat',
                'rarity' => 'common',
                'svg_content' => '<script>alert(1)</script><circle cx="1" cy="1" r="1" />',
            ])
            ->assertSessionHasErrors('svg_content');

        $this->assertDatabaseMissing('pet_skins', ['name' => 'XSS test']);
    }

    public function test_feed_requires_a_fresh_server_challenge(): void
    {
        $user = $this->user();

        $pet = $user->pets()->create([
            'type' => 'kitten',
            'name' => 'Кормилец',
            'hunger' => 60,
            'happiness' => 60,
            'level' => 1,
            'experience' => 0,
            'is_active' => true,
            'is_dead' => false,
        ]);

        $this->actingAs($user)
            ->post('/pet/feed', ['success_level' => 'perfect'])
            ->assertSessionHasErrors(['challenge', 'angle']);

        $challenge = $this->actingAs($user)->getJson('/pet/skill-challenge')->assertOk()->json();

        $this->actingAs($user)
            ->post('/pet/feed', [
                'challenge' => $challenge['challenge'],
                'angle' => $challenge['target'],
            ])
            ->assertSessionHasNoErrors();

        $this->assertSame(90, $pet->fresh()->hunger);

        // The same challenge cannot be replayed.
        $this->actingAs($user)
            ->post('/pet/feed', [
                'challenge' => $challenge['challenge'],
                'angle' => $challenge['target'],
            ])
            ->assertSessionHas('error');

        $this->assertSame(90, $pet->fresh()->hunger);
    }

    public function test_admin_only_pet_cannot_be_listed_on_auction(): void
    {
        $user = $this->user();
        $species = \App\Models\PetSpecies::where('is_admin_only', true)->firstOrFail();

        $pet = $user->pets()->create([
            'species_id' => $species->id,
            'type' => 'adm_ham_egp',
            'name' => 'XIVIVIDE',
            'hunger' => 70,
            'happiness' => 70,
            'level' => 1,
            'experience' => 0,
            'is_active' => false,
            'is_dead' => false,
        ]);

        Order::create([
            'user_id' => $user->id,
            'title' => 'Ценз',
            'description' => 'Сдан',
            'reward' => 500,
            'target_schema' => ['tables' => []],
            'trap_blocks' => [],
            'status' => 'completed',
            'difficulty' => 'easy',
        ]);

        $this->actingAs($user)
            ->post('/auction', [
                'item_type' => 'pet',
                'item_id' => $pet->id,
                'price' => 20000,
            ])
            ->assertSessionHasErrors('item_id');

        $this->assertSame(0, AuctionLot::where('item_id', $pet->id)->count());
    }
}
