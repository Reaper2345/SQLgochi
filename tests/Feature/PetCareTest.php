<?php

namespace Tests\Feature;

use App\Models\Pet;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class PetCareTest extends TestCase
{
    use DatabaseTransactions;

    private function user(): User
    {
        $user = User::create([
            'name' => 'Care '.uniqid(),
            'email' => 'care.'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    private function pet(User $user, ?string $lastDecay): Pet
    {
        return Pet::create([
            'user_id' => $user->id,
            'type' => 'kitten',
            'name' => 'Питомец ухода',
            'hunger' => 50,
            'happiness' => 50,
            'level' => 1,
            'experience' => 0,
            'is_active' => true,
            'is_dead' => false,
            'last_decay_at' => $lastDecay,
        ]);
    }

    public function test_stats_decay_over_time_on_dashboard(): void
    {
        $user = $this->user();
        $pet = $this->pet($user, now()->subHours(10)->toDateTimeString());

        $this->actingAs($user)
            ->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('pet.hunger', 20)
                ->where('pet.happiness', 30)
                ->where('pet.care.key', 'hungry'));
    }

    public function test_no_decay_within_an_hour(): void
    {
        $user = $this->user();
        $pet = $this->pet($user, now()->subMinutes(20)->toDateTimeString());

        $this->actingAs($user)->get('/dashboard')->assertOk();

        $this->assertSame(50, (int) $pet->fresh()->hunger);
        $this->assertSame(50, (int) $pet->fresh()->happiness);
    }
}
