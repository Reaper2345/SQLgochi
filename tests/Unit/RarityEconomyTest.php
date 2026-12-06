<?php

namespace Tests\Unit;

use Tests\TestCase;

class RarityEconomyTest extends TestCase
{
    public function test_drop_weights_cover_all_four_tiers(): void
    {
        $weights = config('rarity.drop_weights');

        $this->assertSame(['common', 'rare', 'epic', 'legendary'], array_keys($weights));
        $this->assertSame(100, $weights['common']);
        $this->assertSame(30, $weights['rare']);
        $this->assertSame(8, $weights['epic']);
        $this->assertSame(1, $weights['legendary']);
    }

    public function test_shop_prices_cover_all_four_tiers_and_increase(): void
    {
        $prices = config('rarity.shop_prices');

        $this->assertSame(['common', 'rare', 'epic', 'legendary'], array_keys($prices));
        $this->assertSame([500, 2000, 8000, 30000], array_values($prices));

        $previous = 0;
        foreach ($prices as $price) {
            $this->assertGreaterThan($previous, $price);
            $previous = $price;
        }
    }

    public function test_every_rarity_tier_has_both_drop_and_price_entries(): void
    {
        foreach (config('rarity.tiers') as $tier) {
            $this->assertArrayHasKey($tier, config('rarity.drop_weights'));
            $this->assertArrayHasKey($tier, config('rarity.shop_prices'));
        }
    }
}
