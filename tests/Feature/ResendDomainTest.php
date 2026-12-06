<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Tests\TestCase;

class ResendDomainTest extends TestCase
{
    use DatabaseTransactions;

    public function test_legacy_domain_cannot_request_a_new_code(): void
    {
        Log::spy();

        $user = User::create([
            'name' => 'Legacy User',
            'email' => 'legacy.user@gmail.com',
            'password' => Hash::make('password123'),
            'email_verified_at' => null,
            'verification_code' => '123456',
        ]);

        $response = $this->actingAs($user)->post('/email/resend-code');

        $response->assertRedirect(route('verification.notice'));
        $response->assertSessionHasErrors('code');

        $message = (string) session('errors')->first('code');

        $this->assertStringContainsString('@mail.ru', $message);
        $this->assertStringContainsString('Запросить новый код нельзя', $message);
        $this->assertStringContainsString('Обратитесь в поддержку: '.config('mail.from.address'), $message);

        // The existing code stays valid for verification.
        $this->assertSame('123456', $user->fresh()->verification_code);

        Log::shouldHaveReceived('warning')
            ->withArgs(fn (string $text, array $context = []): bool => $text === 'Resend blocked for disallowed domain'
                && ($context['user_id'] ?? null) === $user->id
                && ($context['email'] ?? null) === 'legacy.user@gmail.com')
            ->once();
    }

    public function test_allowed_domain_can_request_a_new_code(): void
    {
        $user = User::create([
            'name' => 'Allowed User',
            'email' => 'allowed.user@mail.ru',
            'password' => Hash::make('password123'),
            'email_verified_at' => null,
            'verification_code' => '111111',
        ]);

        $response = $this->actingAs($user)->post('/email/resend-code');

        $response->assertSessionHasNoErrors();
        $response->assertSessionHas('success');

        $this->assertNotSame('111111', $user->fresh()->verification_code);
        $this->assertMatchesRegularExpression('/^\d{6}$/', (string) $user->fresh()->verification_code);
    }
}
