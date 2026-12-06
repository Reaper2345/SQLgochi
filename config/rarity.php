<?php

/*
|--------------------------------------------------------------------------
| Rarity tiers
|--------------------------------------------------------------------------
|
| `layers` counts the *extra* decorative SVG layers a pet renders on top of
| its base silhouette. Common renders none, so existing common pets stay
| pixel-identical to the pre-rarity renderer.
|
| resources/js/lib/rarity.ts mirrors these numbers; update both together.
|
*/

return [
    'tiers' => ['common', 'rare', 'epic', 'legendary'],

    'layers' => [
        'common' => 0,
        'rare' => 1,
        'epic' => 2,
        'legendary' => 3,
    ],

    'labels' => [
        'common' => 'обычный',
        'rare' => 'редкий',
        'epic' => 'эпический',
        'legendary' => 'легендарный',
    ],

    'colors' => [
        'common' => '#a3a3a3',
        'rare' => '#7fa6c9',
        'epic' => '#b8a9c9',
        'legendary' => '#c9a961',
    ],

    /*
    |----------------------------------------------------------------------
    | Gameplay economy
    |----------------------------------------------------------------------
    |
    | `drop_weights` — relative chance of a tier when the main wheel or the
    | shop hands out a pet. `shop_prices` — Yuan cost of a species.
    |
    */

    'drop_weights' => [
        'common' => 100,
        'rare' => 30,
        'epic' => 8,
        'legendary' => 1,
    ],

    'shop_prices' => [
        'common' => 500,
        'rare' => 2000,
        'epic' => 8000,
        'legendary' => 30000,
    ],
];
