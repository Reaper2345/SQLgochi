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
*/

return [
    'cost' => 100,

    'segments' => [
        [
            'key' => 'coins_50',
            'label' => '50 ¥',
            'type' => 'coins',
            'rarity' => 'common',
            'weight' => 24,
            'amount' => 50,
            'color' => '#123044',
        ],
        [
            'key' => 'dry_food_x2',
            'label' => 'Dry food ×2',
            'type' => 'item',
            'rarity' => 'common',
            'weight' => 20,
            'item' => 'dry_food',
            'quantity' => 2,
            'color' => '#0d1d2e',
        ],
        [
            'key' => 'skin_party_hat',
            'label' => 'Party Hat',
            'type' => 'skin',
            'rarity' => 'common',
            'weight' => 16,
            'skin' => 'party_hat',
            'color' => '#123044',
        ],
        [
            'key' => 'premium_food',
            'label' => 'Premium food',
            'type' => 'item',
            'rarity' => 'rare',
            'weight' => 14,
            'item' => 'premium_food',
            'quantity' => 1,
            'color' => '#0d1d2e',
        ],
        [
            'key' => 'coins_250',
            'label' => '250 ¥',
            'type' => 'coins',
            'rarity' => 'rare',
            'weight' => 10,
            'amount' => 250,
            'color' => '#123044',
        ],
        [
            'key' => 'skin_round_glasses',
            'label' => 'Round Glasses',
            'type' => 'skin',
            'rarity' => 'rare',
            'weight' => 8,
            'skin' => 'round_glasses',
            'color' => '#164e63',
        ],
        [
            'key' => 'pet_hamster',
            'label' => 'Hamster',
            'type' => 'pet',
            'rarity' => 'rare',
            'weight' => 5,
            'pet' => 'hamster',
            'color' => '#3f2d1a',
        ],
        [
            'key' => 'pet_matted_cat',
            'label' => 'Matted Cat',
            'type' => 'pet',
            'rarity' => 'epic',
            'weight' => 3,
            'pet' => 'matted_cat',
            'color' => '#2b1b3d',
        ],
    ],
];
