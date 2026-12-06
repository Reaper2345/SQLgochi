<?php

/*
|--------------------------------------------------------------------------
| Wheel of Fortune
|--------------------------------------------------------------------------
|
| Each segment is a prize. `weight` is relative, so the odds of a segment
| are weight / sum(weights). Order matters: it is also the drawing order
| around the wheel, so the frontend uses the index to aim the spin.
|
| Pets are a single generic segment: the actual species is drawn from
| `pet_species` weighted by rarity (config/rarity.php → drop_weights).
| Skins are no longer part of this wheel — they live on /wheel/skins and are
| driven by the `wheel_prizes` table (wheel_slug = "skins").
|
*/

return [
    'cost' => (int) env('WHEEL_COST', 200),

    // Dedicated skin wheel (/wheel/skins).
    'skins_cost' => (int) env('SKINS_WHEEL_COST', 900),

    'segments' => [
        [
            'key' => 'coins_50',
            'label' => '50 ¥',
            'type' => 'coins',
            'rarity' => 'common',
            'weight' => 35,
            'amount' => 50,
            'color' => '#123044',
        ],
        [
            'key' => 'dry_food_x2',
            'label' => 'Сухой корм ×2',
            'type' => 'item',
            'rarity' => 'common',
            'weight' => 29,
            'item' => 'dry_food',
            'quantity' => 2,
            'color' => '#0d1d2e',
        ],
        [
            'key' => 'premium_food',
            'label' => 'Премиум-корм',
            'type' => 'item',
            'rarity' => 'rare',
            'weight' => 20,
            'item' => 'premium_food',
            'quantity' => 1,
            'color' => '#0d1d2e',
        ],
        [
            'key' => 'coins_250',
            'label' => '250 ¥',
            'type' => 'coins',
            'rarity' => 'rare',
            'weight' => 12,
            'amount' => 250,
            'color' => '#123044',
        ],
        // One generic pet segment; the species itself is random.
        [
            'key' => 'pet_random',
            'label' => 'Питомец',
            'type' => 'pet',
            'rarity' => 'rare',
            'weight' => 4,
            'color' => '#3f2d1a',
        ],
    ],
];
