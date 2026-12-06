<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use App\Services\SeasonService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Inertia\Testing\AssertableInertia;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SeasonLeaderboardTest extends TestCase
{
    use DatabaseTransactions;

    private function user(string $suffix): User
    {
        $user = User::create([
            'name' => 'Season '.$suffix,
            'email' => 'season.'.$suffix.'@mail.ru',
            'password' => Hash::make('password123'),
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    private function completedOrder(User $user, float $reward, ?string $when = null): Order
    {
        $order = Order::create([
            'user_id' => $user->id,
            'title' => 'Сезонный заказ '.uniqid(),
            'description' => 'Проверка сезонов.',
            'reward' => $reward,
            'target_schema' => ['tables' => []],
            'trap_blocks' => [],
            'status' => 'completed',
            'difficulty' => 'easy',
        ]);

        if ($when !== null) {
            $order->forceFill(['updated_at' => $when])->save();
        }

        return $order;
    }

    public function test_season_points_rank_completed_orders_of_the_month(): void
    {
        $alpha = $this->user('alpha');
        $beta = $this->user('beta');

        $this->completedOrder($alpha, 1000);
        $this->completedOrder($alpha, 500);
        $this->completedOrder($beta, 2000);
        $this->completedOrder($beta, 3000);

        // Прошлый месяц в текущий сезон не попадает.
        $this->completedOrder($alpha, 9999, now()->subMonth()->startOfMonth()->toDateTimeString());

        $service = app(SeasonService::class);
        $leaders = $service->leaders(10);

        $this->assertGreaterThanOrEqual(2, $leaders->count());
        $this->assertSame($beta->id, $leaders[0]['id']);
        $this->assertSame(5000.0, $leaders[0]['points']);
        $this->assertSame(2, $leaders[0]['completed']);

        $alphaRow = $leaders->firstWhere('id', $alpha->id);
        $this->assertSame(1500.0, $alphaRow['points']);

        $stats = $service->statsFor($alpha);
        $this->assertSame(1500.0, $stats['points']);
        $this->assertSame(2, $stats['completed']);
        $this->assertSame(2, $stats['place']);
    }

    public function test_history_lists_previous_month_winner(): void
    {
        $user = $this->user('history');
        $previousMonth = now()->subMonthsNoOverflow(1)->startOfMonth()->addDays(2);
        $this->completedOrder($user, 700, $previousMonth->toDateTimeString());

        $history = app(SeasonService::class)->history(3);

        $this->assertCount(3, $history);

        $row = collect($history)->firstWhere('winner', $user->name);
        $this->assertNotNull($row, 'Победитель прошлого месяца должен попасть в историю.');
        $this->assertSame(700.0, $row['points']);
        $this->assertSame(1, $row['completed']);
    }

    public function test_leaderboard_page_exposes_season_data(): void
    {
        $user = $this->user('page');
        $this->completedOrder($user, 1200);

        $this->actingAs($user)
            ->get('/leaderboard')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Leaderboard')
                ->has('season')
                ->has('seasonLeaders')
                ->where('seasonMe.points', 1200)
                ->where('seasonMe.completed', 1));
    }
}
