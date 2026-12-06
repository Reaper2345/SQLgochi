<?php

namespace Tests\Unit;

use App\Rules\AllowedEmailDomain;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class AllowedEmailDomainTest extends TestCase
{
    #[DataProvider('emailProvider')]
    public function test_it_accepts_only_allowed_domains(string $email, bool $expected): void
    {
        $this->assertSame($expected, AllowedEmailDomain::allows($email));
    }

    /**
     * @return array<string, array{0: string, 1: bool}>
     */
    public static function emailProvider(): array
    {
        return [
            'mail.ru' => ['architect@mail.ru', true],
            'inbox.ru' => ['architect@inbox.ru', true],
            'uppercase domain' => ['A@MAIL.RU', true],
            'trailing whitespace' => ['architect@inbox.ru   ', true],
            'gmail' => ['architect@gmail.com', false],
            'mail.ru subdomain suffix trap' => ['architect@mail.ru.evil.com', false],
            'inbox.ru subdomain suffix trap' => ['architect@inbox.ru.evil.com', false],
            'real subdomain' => ['architect@sub.mail.ru', false],
            'empty string' => ['', false],
            'no at sign' => ['architect.mail.ru', false],
        ];
    }

    public function test_it_exposes_a_single_domain_list(): void
    {
        $this->assertSame(['mail.ru', 'inbox.ru'], AllowedEmailDomain::DOMAINS);
    }
}
