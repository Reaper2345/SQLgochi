<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class LegacyVerifyTest extends TestCase
{
    use DatabaseTransactions;

    private function legacyUser(): User
    {
        return User::create([
            'name' => 'Legacy User',
            'email' => 'legacy.user+'.uniqid().'@gmail.com',
            'password' => Hash::make('password123'),
            'email_verified_at' => null,
            'verification_code' => '654321',
        ]);
    }

    public function test_legacy_user_can_verify_with_an_existing_code(): void
    {
        $user = $this->legacyUser();

        $response = $this->actingAs($user)->post(route('verification.code'), [
            'code' => '654321',
        ]);

        $response->assertRedirect(route('dashboard'));
        $response->assertSessionHasNoErrors();
        $response->assertSessionHas('success');

        $user->refresh();

        $this->assertNotNull($user->email_verified_at);
        $this->assertNull($user->verification_code);
    }

    public function test_legacy_user_with_wrong_code_stays_unverified(): void
    {
        $user = $this->legacyUser();

        $response = $this->actingAs($user)->post(route('verification.code'), [
            'code' => '000000',
        ]);

        $response->assertSessionHasErrors('code');

        $user->refresh();

        $this->assertNull($user->email_verified_at);
        $this->assertSame('654321', $user->verification_code);
    }
}
