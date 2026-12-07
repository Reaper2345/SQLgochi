<?php

namespace Tests\Feature;

use App\Models\DailyTask;
use App\Models\Order;
use App\Models\PetSkin;
use App\Models\User;
use App\Services\PetSkillChallengeService;
use App\Services\SqlGuardService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuditRegressionTest extends TestCase
{
    use DatabaseTransactions;

    private function user(string $role = 'user'): User
    {
        $user = User::create([
            'name' => 'Audit Regression '.uniqid(),
            'email' => 'audit.regression.'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
            'role' => $role,
            'balance' => 1000,
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    public function test_verified_user_is_not_unverified_by_resend(): void
    {
        $user = $this->user();

        $this->actingAs($user)
            ->post('/email/resend-code')
            ->assertRedirect(route('dashboard'));

        $this->assertNotNull($user->fresh()->email_verified_at);
    }

    public function test_admin_cannot_grant_zero_money_as_decimal_string(): void
    {
        $admin = $this->user('admin');
        $player = $this->user();
        $before = (float) $player->balance;

        $this->actingAs($admin)
            ->post("/admin/users/{$player->id}/money", ['amount' => '0.00'])
            ->assertSessionHasErrors('amount');

        $this->assertSame($before, (float) $player->fresh()->balance);
    }

    public function test_sql_guard_blocks_executable_mysql_comments(): void
    {
        $guard = app(SqlGuardService::class);

        $this->assertNotNull($guard->check('SELECT 1 /*!50000 , 2 */'));
        $this->assertNull($guard->check('SELECT 1'));
    }

    public function test_admin_catalog_update_skin_validates_svg_content(): void
    {
        $admin = $this->user('admin');
        $skin = PetSkin::create([
            'name' => 'Audit skin '.uniqid(),
            'type' => 'hat',
            'layer_type' => 'hat',
            'rarity' => 'common',
            'image_path' => 'skins/audit.svg',
        ]);

        $this->actingAs($admin)
            ->patch("/admin/catalog/skins/{$skin->id}", [
                'name' => $skin->name,
                'type' => 'hat',
                'rarity' => 'common',
                'svg_content' => '<svg><script>alert(1)</script></svg>',
            ])
            ->assertSessionHasErrors('svg_content');
    }

    public function test_admin_cannot_edit_an_order_that_is_ready_for_queries(): void
    {
        $admin = $this->user('admin');
        $owner = $this->user();
        $order = Order::create([
            'user_id' => $owner->id,
            'title' => 'Locked order',
            'description' => 'Already in progress',
            'reward' => 500,
            'target_schema' => ['tables' => []],
            'trap_blocks' => [],
            'status' => 'ready_for_queries',
            'difficulty' => 'easy',
        ]);

        $this->actingAs($admin)
            ->put("/admin/orders/{$order->id}", [
                'title' => 'Changed',
                'description' => 'Changed',
                'reward' => 500,
                'difficulty' => 'easy',
                'target_schema' => '{"tables":[]}',
                'trap_blocks' => '[]',
            ])
            ->assertSessionHas('error');

        $this->assertSame('Locked order', $order->fresh()->title);
    }

    public function test_feed_without_a_pet_does_not_complete_daily_task(): void
    {
        $user = $this->user();
        $challenge = app(PetSkillChallengeService::class)->start($user);

        $this->actingAs($user)
            ->post('/pet/feed', [
                'challenge' => $challenge['challenge'],
                'angle' => $challenge['target'],
            ])
            ->assertSessionHas('error');

        $this->assertSame(0, DailyTask::where('user_id', $user->id)->where('task_key', 'feed')->count());
    }
}
