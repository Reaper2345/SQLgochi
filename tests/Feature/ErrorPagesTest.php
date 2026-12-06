<?php

namespace Tests\Feature;

use Tests\TestCase;

class ErrorPagesTest extends TestCase
{
    public function test_missing_page_renders_themed_404(): void
    {
        $response = $this->get('/this-page-does-not-exist');

        $response->assertNotFound();
        $response->assertSee('Такого заказа нет');
        $response->assertSee('На дашборд');
    }

    public function test_error_views_exist_for_common_codes(): void
    {
        foreach (['403', '404', '419', '500', '503'] as $code) {
            $this->assertFileExists(resource_path("views/errors/{$code}.blade.php"), "Нет страницы ошибки {$code}");
        }

        $this->assertFileExists(resource_path('views/errors/base.blade.php'));
    }
}
