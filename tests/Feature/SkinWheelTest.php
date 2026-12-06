<?php

namespace Tests\Feature;

use App\Models\PetSkin;
use App\Models\User;
use App\Models\WheelPrize;
use App\Services\SkinWheelService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SkinWheelTest extends TestCase
{
    use DatabaseTransactions;

    private function user(float $balance = 100000): User
    {
        return User::create([
            'name' => 'Wheel Tester',
            'email' => 'wheel.tester+'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
            'email_verified_at' => now(),
            'balance' => $balance,
        ]);
    }

    private function prizes(): array
    {
        $skins = PetSkin::query()->orderBy('id')->limit(3)->get();

        $this->assertGreaterThanOrEqual(3, $skins->count(), 'Seed at least three skins first.');

        $weights = [40, 25, 5];
        $created = [];

        foreach ($skins as $index => $skin) {
            $created[] = WheelPrize::create([
                'wheel_slug' => 'skins',
                'prize_type' => 'skin',
                'prize_id' => $skin->id,
                'weight' => $weights[$index],
                'is_active' => true,
            ]);
        }

        return $created;
    }

    public function test_spin_returns_only_active_skin_prizes(): void
    {
        $this->prizes();
        $user = $this->user();

        $result = app(SkinWheelService::class)->spin($user);

        $this->assertSame('skin', $result['prize']->prize_type);
        $this->assertInstanceOf(PetSkin::class, $result['skin']);
        $this->assertSame($result['prize']->prize_id, $result['skin']->id);
    }

    public function test_winning_a_skin_adds_it_to_the_wardrobe(): void
    {
        $this->prizes();
        $user = $this->user();

        $result = app(SkinWheelService::class)->spin($user);

        $this->assertDatabaseHas('user_skins', [
            'user_id' => $user->id,
            'pet_skin_id' => $result['skin']->id,
        ]);
    }

    public function test_every_weighted_prize_can_be_drawn(): void
    {
        $created = $this->prizes();
        $user = $this->user(5000000);

        $service = app(SkinWheelService::class);
        $seen = [];

        for ($i = 0; $i < 1000; $i++) {
            $seen[$service->spin($user)['prize']->id] = true;
        }

        foreach ($created as $prize) {
            $this->assertArrayHasKey($prize->id, $seen, "Prize {$prize->id} never rolled in 1000 spins.");
        }
    }

    public function test_spin_costs_yuan_and_rejects_poor_players(): void
    {
        $this->prizes();
        $rich = $this->user();
        $cost = app(SkinWheelService::class)->cost();
        $before = (float) $rich->balance;

        app(SkinWheelService::class)->spin($rich);

        $this->assertSame($before - $cost, (float) $rich->fresh()->balance);

        $this->expectException(\RuntimeException::class);
        app(SkinWheelService::class)->spin($this->user($cost - 1));
    }
}
