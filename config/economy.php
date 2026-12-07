<?php

/*
|--------------------------------------------------------------------------
| Экономика SQLgochi
|--------------------------------------------------------------------------
|
| Курс на медленное развитие: базовые награды ниже, дневные бонусы скромнее,
| дорогие покупки остаются. Все значения — в юанях.
|
*/

return [
    // Стартовый капитал нового архитектора.
    'starting_balance' => 1500,

    // Ежедневный бонус: base * день серии, но не больше cap дней.
    'daily_bonus_base' => 60,
    'daily_bonus_cap' => 5,

    // Бонус к награде заказа дня, %.
    'daily_order_bonus_percent' => 25,

    // Соревновательные срочные заказы: появляются сами, платят только первому сдавшему.
    'competitive_orders' => [
        'enabled' => (bool) env('COMPETITIVE_ORDERS_ENABLED', true),
        'daily_quota' => (int) env('COMPETITIVE_ORDERS_DAILY_QUOTA', 2),
        'chance_percent' => (int) env('COMPETITIVE_ORDERS_CHANCE_PERCENT', 8),
        'active_limit' => (int) env('COMPETITIVE_ORDERS_ACTIVE_LIMIT', 1),
        'lifetime_minutes' => (int) env('COMPETITIVE_ORDERS_LIFETIME_MINUTES', 45),
        'reward_multiplier' => (float) env('COMPETITIVE_ORDERS_REWARD_MULTIPLIER', 0.5),
        'min_reward' => (int) env('COMPETITIVE_ORDERS_MIN_REWARD', 400),
    ],

    // Награды за заказы по сложности.
    'order_rewards' => [
        'easy' => 800,
        'hard' => 2000,
    ],

    // Стоимость колёс задаётся в config/wheel.php (WHEEL_COST / SKINS_WHEEL_COST).

    /*
    | Pity-система: сколько прокруток без хорошего приза терпим.
    | Основное колесо гарантирует питомца, колесо скинов — редкий+ скин.
    */
    'wheel_pity' => [
        'main' => 12,
        'skins' => 10,
    ],

    /*
    | Ежедневный протокол: три задачи, награда выдаётся сразу за каждую.
    */
    'daily_tasks' => [
        'feed' => ['label' => 'Покормите питомца', 'reward' => 40],
        'order' => ['label' => 'Сдайте заказ', 'reward' => 120],
        'clean_query' => ['label' => 'Выполните чистый SELECT', 'reward' => 40],
    ],

    /*
    | Аукцион: минимальная стартовая цена зависит от редкости предмета.
    */
    'auction' => [
        'min_start_skin' => [
            'common' => 400,
            'rare' => 900,
            'epic' => 2500,
            'legendary' => 6000,
        ],
        'fee_percent' => 5,

        // Анти-отмывание: торговый ценз и потолок цены.
        'min_completed_orders' => 1,
        'block_linked_devices' => true,
        'block_shared_ip' => false,
        'max_price_multiplier' => 3,
        'wash_fee_percent' => 30,

        // Ориентировочная стоимость скинов для расчёта потолка/комиссии.
        'skin_values' => [
            'common' => 500,
            'rare' => 1500,
            'epic' => 5000,
            'legendary' => 12000,
        ],
        'min_start' => [
            'common' => 500,
            'rare' => 1500,
            'epic' => 5000,
            'legendary' => 15000,
        ],
        'step_percent' => 10,
        'step_min' => 100,
        'duration_days' => 7,
        'anti_snipe_minutes' => 2,
    ],

    /*
    | Навыки: пассивные улучшения за юани. per_level — доля или целое.
    */
    'skills' => [
        'reward_boost' => [
            'title' => 'Переговоры',
            'description' => '+3% юаней за каждый сданный заказ',
            'max' => 5,
            'costs' => [800, 1800, 3200, 5000, 8000],
            'per_level' => 0.03,
        ],
        'xp_boost' => [
            'title' => 'Ускоренное обучение',
            'description' => '+10% опыта питомцу за заказ',
            'max' => 3,
            'costs' => [1000, 2500, 5000],
            'per_level' => 0.10,
        ],
        'wheel_discount' => [
            'title' => 'Свой человек на колесе',
            'description' => '−5% к стоимости прокрутки',
            'max' => 3,
            'costs' => [800, 2000, 4000],
            'per_level' => 0.05,
        ],
        'pity_boost' => [
            'title' => 'Чутьё на призы',
            'description' => '−1 прокрутка до гарантии',
            'max' => 3,
            'costs' => [1200, 2600, 5000],
            'per_level' => 1,
        ],
    ],

    // Награды за достижения (ниже, чтобы не разгонять экономику).
    'achievements' => [
        'first_order' => 200,
        'five_orders' => 700,
        'ten_orders' => 1500,
        'legendary_pet' => 1200,
        'rich_architect' => 1500,
        'wheel_regular' => 300,
        'streak_seven' => 800,
        'first_sale' => 600,
        'collector_five' => 900,
    ],
];
