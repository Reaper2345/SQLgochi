<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class RegisterDomainTest extends TestCase
{
    use DatabaseTransactions;

    private const MESSAGE = 'Регистрация доступна только с почтой @mail.ru или @inbox.ru.';

    public function test_rules_page_is_available_to_guests(): void
    {
        $this->get('/rules')->assertOk();
    }

    public function test_registration_with_gmail_is_rejected(): void
    {
        $response = $this->postJson('/register', [
            'name' => 'Дом Тест',
            'email' => 'user@gmail.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'rules_accepted' => true,
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['email']);
        $this->assertSame(self::MESSAGE, $response->json('errors.email.0'));

        $this->assertDatabaseMissing('users', ['email' => 'user@gmail.com']);
    }

    public function test_registration_without_rules_acceptance_is_rejected(): void
    {
        $email = 'no-rules-'.uniqid().'@mail.ru';

        $response = $this->postJson('/register', [
            'name' => 'Без правил',
            'email' => $email,
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['rules_accepted']);
        $this->assertDatabaseMissing('users', ['email' => $email]);
    }

    // Fortify JSON contract: JSON clients get 201 on success. If Fortify config changes to redirect-based, update this assertion together with config/fortify.php.
    public function test_registration_with_mail_ru_passes_the_domain_gate(): void
    {
        $email = 'domain.gate.'.uniqid().'@mail.ru';

        $response = $this->postJson('/register', [
            'name' => 'Дом Тест',
            'email' => $email,
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'rules_accepted' => true,
        ]);

        $response->assertStatus(201);

        $this->assertDatabaseHas('users', ['email' => $email]);
    }
}
