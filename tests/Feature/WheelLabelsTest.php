<?php

namespace Tests\Feature;

use App\Models\Pet;
use App\Models\User;
use App\Services\WheelService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class WheelLabelsTest extends TestCase
{
    use DatabaseTransactions;

    public function test_wheel_config_has_a_single_generic_pet_segment(): void
    {
        $segments = config('wheel.segments');
        $petSegments = array_values(array_filter($segments, fn (array $s): bool => $s['type'] === 'pet'));

        $this->assertCount(1, $petSegments, 'Pets must be one generic segment.');
        $this->assertSame('pet_random', $petSegments[0]['key']);
        $this->assertSame('Питомец', $petSegments[0]['label']);
        $this->assertSame(4, $petSegments[0]['weight'], 'Pet weight follows the rebalanced economy (4% + pity).');
    }

    public function test_wheel_config_no_longer_hardcodes_species_labels(): void
    {
        $keys = array_column(config('wheel.segments'), 'key');

        $this->assertNotContains('pet_hamster', $keys);
        $this->assertNotContains('pet_matted_cat', $keys);
    }

    public function test_generic_pet_segment_still_creates_a_pet_with_species_id(): void
    {
        $user = User::create([
            'name' => 'Generic Pet Tester',
            'email' => 'generic.pet+'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
            'balance' => 500000,
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        $wheel = app(WheelService::class);
        $pet = null;

        for ($i = 0; $i < 200 && $pet === null; $i++) {
            $wheel->spin($user);
            $pet = Pet::where('user_id', $user->id)->whereNotNull('species_id')->first();
        }

        $this->assertNotNull($pet, 'Generic pet segment did not produce a pet.');
        $this->assertNotNull($pet->species_id);
    }
}
