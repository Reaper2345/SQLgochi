<?php

/*
|--------------------------------------------------------------------------
| Pet shop catalogue
|--------------------------------------------------------------------------
|
| `effect` values are applied to the active pet when the item is used from
| the inventory. Prices are in Yuan (¥).
|
*/

return [
    'items' => [
        'dry_food' => [
            'name' => 'Dry food',
            'description' => 'A plain bag of kibble. Keeps the bowl full.',
            'price' => 50,
            'effect' => ['hunger' => 20],
            'icon' => '🥣',
            'rarity' => 'common',
        ],
        'premium_food' => [
            'name' => 'Premium food',
            'description' => 'Chef-grade pâté. The good stuff.',
            'price' => 120,
            'effect' => ['hunger' => 50],
            'icon' => '🍖',
            'rarity' => 'rare',
        ],
        'catnip_toy' => [
            'name' => 'Catnip toy',
            'description' => 'A fuzzy mouse that makes the whole room spin.',
            'price' => 80,
            'effect' => ['happiness' => 25],
            'icon' => '🧶',
            'rarity' => 'common',
        ],
    ],
];
