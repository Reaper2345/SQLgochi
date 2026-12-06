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
            'name' => 'Сухой корм',
            'description' => 'Простой сухой корм. Миска всегда полная.',
            'price' => 50,
            'effect' => ['hunger' => 20],
            'icon' => '🥣',
            'rarity' => 'common',
        ],
        'premium_food' => [
            'name' => 'Премиум-корм',
            'description' => 'Паштет шеф-повара. Лучшее для питомца.',
            'price' => 120,
            'effect' => ['hunger' => 50],
            'icon' => '🍖',
            'rarity' => 'rare',
        ],
        'catnip_toy' => [
            'name' => 'Игрушка с кошачьей мятой',
            'description' => 'Пушистая мышка, от которой кружится голова.',
            'price' => 80,
            'effect' => ['happiness' => 25],
            'icon' => '🧶',
            'rarity' => 'common',
        ],
    ],
];
