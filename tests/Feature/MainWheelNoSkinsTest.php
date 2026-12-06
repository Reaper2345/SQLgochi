<?php

namespace Tests\Feature;

use Tests\TestCase;

class MainWheelNoSkinsTest extends TestCase
{
    public function test_main_wheel_config_has_no_skin_segments(): void
    {
        $segments = config('wheel.segments');

        $this->assertNotEmpty($segments);

        foreach ($segments as $segment) {
            $this->assertNotSame('skin', $segment['type'], 'Skins moved to their own wheel.');
        }
    }

    public function test_main_wheel_weights_still_sum_to_one_hundred(): void
    {
        $total = array_sum(array_column(config('wheel.segments'), 'weight'));

        $this->assertSame(100, $total);
    }

    public function test_no_database_prize_rows_point_the_main_wheel_at_skins(): void
    {
        $this->assertDatabaseMissing('wheel_prizes', [
            'wheel_slug' => 'main',
            'prize_type' => 'skin',
        ]);
    }

    public function test_skin_wheel_prizes_are_skins_only(): void
    {
        foreach (\App\Models\WheelPrize::where('wheel_slug', 'skins')->get() as $prize) {
            $this->assertSame('skin', $prize->prize_type);
            $this->assertNotNull($prize->prize_id);
        }
    }
}
