<?php

namespace Database\Seeders;

use App\Models\Order;
use Illuminate\Database\Seeder;

/**
 * Production-safe order briefs. They are both playable contracts and templates
 * for the random competitive-order spawner, so a fresh VPS is never empty.
 */
class StarterOrderSeeder extends Seeder
{
    public function run(): void
    {
        $orders = [
            [
                'title' => 'Складской учёт: остатки по складам',
                'description' => 'Спроектируйте схему для сети складов: товары, склады и остатки. Один товар может лежать на нескольких складах, а количество не должно дублироваться в справочнике товара.',
                'reward' => 800,
                'difficulty' => 'easy',
                'target_schema' => [
                    'tables' => [
                        [
                            'name' => 'products',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint'],
                                ['name' => 'name', 'type' => 'varchar(255)'],
                                ['name' => 'sku', 'type' => 'varchar(64)'],
                                ['name' => 'base_price', 'type' => 'decimal(10,2)'],
                            ],
                        ],
                        [
                            'name' => 'warehouses',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint'],
                                ['name' => 'name', 'type' => 'varchar(255)'],
                                ['name' => 'address', 'type' => 'varchar(255)'],
                            ],
                        ],
                        [
                            'name' => 'stock_items',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint'],
                                ['name' => 'product_id', 'type' => 'bigint', 'foreign_key' => 'products.id'],
                                ['name' => 'warehouse_id', 'type' => 'bigint', 'foreign_key' => 'warehouses.id'],
                                ['name' => 'quantity', 'type' => 'int'],
                            ],
                        ],
                    ],
                ],
                'trap_blocks' => [
                    [
                        'id' => 'stock_quantity_in_product',
                        'type' => 'denormalization',
                        'description' => 'Не храните общее количество товара в products: остатки должны жить в stock_items по паре товар-склад.',
                        'severity' => 'high',
                    ],
                    [
                        'id' => 'duplicate_stock_row',
                        'type' => 'missing_constraint',
                        'description' => 'Пара product_id + warehouse_id должна быть уникальной, иначе остаток раздваивается.',
                        'severity' => 'medium',
                    ],
                ],
            ],
            [
                'title' => 'Онлайн-школа: курсы и прогресс',
                'description' => 'Спроектируйте платформу курсов: студенты записываются на курсы, курсы состоят из уроков, а прогресс хранится отдельно для каждого студента и урока.',
                'reward' => 1200,
                'difficulty' => 'easy',
                'target_schema' => [
                    'tables' => [
                        [
                            'name' => 'students',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint'],
                                ['name' => 'full_name', 'type' => 'varchar(255)'],
                                ['name' => 'email', 'type' => 'varchar(255)'],
                            ],
                        ],
                        [
                            'name' => 'courses',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint'],
                                ['name' => 'title', 'type' => 'varchar(255)'],
                                ['name' => 'description', 'type' => 'text'],
                            ],
                        ],
                        [
                            'name' => 'lessons',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint'],
                                ['name' => 'course_id', 'type' => 'bigint', 'foreign_key' => 'courses.id'],
                                ['name' => 'title', 'type' => 'varchar(255)'],
                                ['name' => 'position', 'type' => 'int'],
                            ],
                        ],
                        [
                            'name' => 'enrollments',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint'],
                                ['name' => 'student_id', 'type' => 'bigint', 'foreign_key' => 'students.id'],
                                ['name' => 'course_id', 'type' => 'bigint', 'foreign_key' => 'courses.id'],
                                ['name' => 'enrolled_at', 'type' => 'timestamp'],
                            ],
                        ],
                        [
                            'name' => 'lesson_progress',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint'],
                                ['name' => 'student_id', 'type' => 'bigint', 'foreign_key' => 'students.id'],
                                ['name' => 'lesson_id', 'type' => 'bigint', 'foreign_key' => 'lessons.id'],
                                ['name' => 'completed_at', 'type' => 'timestamp', 'nullable' => true],
                            ],
                        ],
                    ],
                ],
                'trap_blocks' => [
                    [
                        'id' => 'progress_in_enrollment',
                        'type' => 'normalization_slip',
                        'description' => 'Прогресс привязан к конкретному уроку, а не только к записи на курс. Нужна отдельная сущность lesson_progress.',
                        'severity' => 'high',
                    ],
                    [
                        'id' => 'duplicate_enrollment',
                        'type' => 'missing_constraint',
                        'description' => 'Студент не может быть записан на один курс дважды: нужна уникальность student_id + course_id.',
                        'severity' => 'medium',
                    ],
                ],
            ],
            [
                'title' => 'Пиццерия: заказы и оплаты',
                'description' => 'Спроектируйте заказы пиццерии: клиенты, меню, позиции заказа и оплаты. Цена позиции должна фиксироваться на момент оформления, а платёж не может существовать без заказа.',
                'reward' => 2000,
                'difficulty' => 'hard',
                'target_schema' => [
                    'tables' => [
                        [
                            'name' => 'customers',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint'],
                                ['name' => 'name', 'type' => 'varchar(255)'],
                                ['name' => 'phone', 'type' => 'varchar(32)'],
                            ],
                        ],
                        [
                            'name' => 'menu_items',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint'],
                                ['name' => 'name', 'type' => 'varchar(255)'],
                                ['name' => 'price', 'type' => 'decimal(10,2)'],
                            ],
                        ],
                        [
                            'name' => 'orders',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint'],
                                ['name' => 'customer_id', 'type' => 'bigint', 'foreign_key' => 'customers.id'],
                                ['name' => 'status', 'type' => 'varchar(32)'],
                                ['name' => 'placed_at', 'type' => 'timestamp'],
                            ],
                        ],
                        [
                            'name' => 'order_items',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint'],
                                ['name' => 'order_id', 'type' => 'bigint', 'foreign_key' => 'orders.id'],
                                ['name' => 'menu_item_id', 'type' => 'bigint', 'foreign_key' => 'menu_items.id'],
                                ['name' => 'quantity', 'type' => 'int'],
                                ['name' => 'unit_price', 'type' => 'decimal(10,2)'],
                            ],
                        ],
                        [
                            'name' => 'payments',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint'],
                                ['name' => 'order_id', 'type' => 'bigint', 'foreign_key' => 'orders.id'],
                                ['name' => 'amount', 'type' => 'decimal(10,2)'],
                                ['name' => 'method', 'type' => 'varchar(32)'],
                                ['name' => 'paid_at', 'type' => 'timestamp'],
                            ],
                        ],
                    ],
                ],
                'trap_blocks' => [
                    [
                        'id' => 'price_drift',
                        'type' => 'denormalization',
                        'description' => 'Цена в order_items должна фиксироваться на момент покупки, иначе изменение меню переписывает старые заказы.',
                        'severity' => 'high',
                    ],
                    [
                        'id' => 'payment_without_order',
                        'type' => 'missing_constraint',
                        'description' => 'Платёж должен ссылаться на существующий заказ через внешний ключ.',
                        'severity' => 'medium',
                    ],
                    [
                        'id' => 'duplicate_total',
                        'type' => 'aggregate_trap',
                        'description' => 'Не храните сумму заказа отдельно, если она не защищена: суммируйте позиции или храните вычисляемое значение.',
                        'severity' => 'low',
                    ],
                ],
            ],
        ];

        foreach ($orders as $order) {
            Order::firstOrCreate(
                ['title' => $order['title'], 'is_competitive' => false],
                [
                    'user_id' => null,
                    'description' => $order['description'],
                    'reward' => $order['reward'],
                    'difficulty' => $order['difficulty'],
                    'status' => 'pending',
                    'target_schema' => $order['target_schema'],
                    'trap_blocks' => $order['trap_blocks'],
                    'is_competitive' => false,
                ],
            );
        }
    }
}
