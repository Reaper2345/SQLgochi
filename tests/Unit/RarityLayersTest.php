<?php

namespace Tests\Unit;

use Tests\TestCase;

class RarityLayersTest extends TestCase
{
    public function test_layers_follow_the_tier_thresholds(): void
    {
        $layers = config('rarity.layers');

        $this->assertSame(0, $layers['common']);
        $this->assertSame(1, $layers['rare']);
        $this->assertSame(2, $layers['epic']);
        $this->assertSame(3, $layers['legendary']);
    }

    public function test_each_tier_adds_exactly_one_layer(): void
    {
        $layers = config('rarity.layers');
        $tiers = config('rarity.tiers');

        foreach (array_slice($tiers, 1) as $index => $tier) {
            $previous = $tiers[$index];
            $this->assertSame(
                $layers[$previous] + 1,
                $layers[$tier],
                "{$tier} must add exactly one layer over {$previous}",
            );
        }

        $this->assertCount(4, $tiers);
    }

    public function test_every_tier_has_label_and_color(): void
    {
        foreach (config('rarity.tiers') as $tier) {
            $this->assertNotEmpty(config("rarity.labels.{$tier}"));
            $this->assertMatchesRegularExpression('/^#[0-9a-f]{6}$/', config("rarity.colors.{$tier}"));
        }
    }
}
