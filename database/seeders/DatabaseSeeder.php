<?php

namespace Database\Seeders;

use App\Models\Order;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Catalogue is safe to seed everywhere.
        $this->call([
            AchievementSeeder::class,
            PetSpeciesSeeder::class,
            PetSkinSeeder::class,
            ExtraCatalogSeeder::class,
            AdmHamEgpSeeder::class,
            XIVSkinSeeder::class,
            XIVMishaSeeder::class,
            WheelPrizeSeeder::class,
            StarterOrderSeeder::class,
        ]);

        // Demo accounts and demo orders must never exist in production.
        if (! app()->environment(['local', 'testing'])) {
            return;
        }

        $admin = User::updateOrCreate(
            ['email' => 'admin@example.com'],
            [
                'name' => 'Admin Architect',
                'password' => Hash::make('password'),
                'role' => 'admin',
                'balance' => 0,
                'email_verified_at' => now(),
                'bio' => 'Keeper of the Architect’s Exchange.',
            ]
        );

        $admin->pets()->updateOrCreate(
            ['is_active' => true],
            [
                'type' => 'kitten',
                'name' => 'Byte',
                'hunger' => 72,
                'happiness' => 88,
                'level' => 2,
                'experience' => 140,
                'is_dead' => false,
            ]
        );

        $players = [
            ['name' => 'Alice Architect', 'email' => 'alice@example.com', 'balance' => 12500.50],
            ['name' => 'Bob Blueprint', 'email' => 'bob@example.com', 'balance' => 8400.00],
            ['name' => 'Carol Query', 'email' => 'carol@example.com', 'balance' => 4300.75],
            ['name' => 'David Index', 'email' => 'david@example.com', 'balance' => 2100.00],
            ['name' => 'Eve Schema', 'email' => 'eve@example.com', 'balance' => 350.25],
        ];

        $testUsers = [];

        foreach ($players as $player) {
            $testUsers[] = User::updateOrCreate(
                ['email' => $player['email']],
                [
                    'name' => $player['name'],
                    'password' => Hash::make('password'),
                    'role' => 'user',
                    'balance' => $player['balance'],
                    'email_verified_at' => now(),
                ]
            );
        }

        Order::updateOrCreate(
            [
                'user_id' => $testUsers[0]->id,
                'title' => 'Городская библиотека: система выдачи',
            ],
            [
                'description' => 'Спроектируйте систему выдачи для центральной библиотеки. Читатели берут экземпляры книг, и каждая выдача должна хранить полную историю.',
                'reward' => (float) config('economy.order_rewards.easy', 1200),
                'difficulty' => 'easy',
                'status' => 'pending',
                'target_schema' => [
                    'tables' => [
                        [
                            'name' => 'authors',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint', 'primary_key' => true],
                                ['name' => 'full_name', 'type' => 'varchar(255)'],
                            ],
                        ],
                        [
                            'name' => 'books',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint', 'primary_key' => true],
                                ['name' => 'author_id', 'type' => 'bigint', 'foreign_key' => 'authors.id'],
                                ['name' => 'title', 'type' => 'varchar(255)'],
                                ['name' => 'isbn', 'type' => 'varchar(32)', 'unique' => true],
                            ],
                        ],
                        [
                            'name' => 'book_copies',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint', 'primary_key' => true],
                                ['name' => 'book_id', 'type' => 'bigint', 'foreign_key' => 'books.id'],
                                ['name' => 'inventory_code', 'type' => 'varchar(64)', 'unique' => true],
                            ],
                        ],
                        [
                            'name' => 'loans',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint', 'primary_key' => true],
                                ['name' => 'copy_id', 'type' => 'bigint', 'foreign_key' => 'book_copies.id'],
                                ['name' => 'reader_id', 'type' => 'bigint', 'foreign_key' => 'readers.id'],
                                ['name' => 'borrowed_at', 'type' => 'timestamp'],
                                ['name' => 'returned_at', 'type' => 'timestamp', 'nullable' => true],
                            ],
                        ],
                        [
                            'name' => 'readers',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint', 'primary_key' => true],
                                ['name' => 'full_name', 'type' => 'varchar(255)'],
                                ['name' => 'email', 'type' => 'varchar(255)', 'unique' => true],
                            ],
                        ],
                    ],
                ],
                'trap_blocks' => [
                    [
                        'id' => 'cascade_loan_history',
                        'type' => 'cascade_conflict',
                        'description' => 'Удаление читателя не должно стирать историю выдач. Используйте ON DELETE RESTRICT для loans.reader_id.',
                        'severity' => 'high',
                    ],
                    [
                        'id' => 'book_vs_copy',
                        'type' => 'normalization_slip',
                        'description' => 'Физический экземпляр — отдельная сущность, не равная изданию. Выдачи должны ссылаться на book_copies, а не на books.',
                        'severity' => 'medium',
                    ],
                ],
            ]
        );

        Order::updateOrCreate(
            [
                'user_id' => $testUsers[1]->id,
                'title' => 'Кофейня: ежедневные заказы',
            ],
            [
                'description' => 'Спроектируйте схему для кофейни: напитки, модификаторы, заказы и оплаты. История платежей должна быть неизменяемой.',
                'reward' => (float) config('economy.order_rewards.hard', 3000),
                'difficulty' => 'hard',
                'status' => 'pending',
                'target_schema' => [
                    'tables' => [
                        [
                            'name' => 'customers',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint', 'primary_key' => true],
                                ['name' => 'name', 'type' => 'varchar(255)'],
                                ['name' => 'email', 'type' => 'varchar(255)', 'unique' => true],
                            ],
                        ],
                        [
                            'name' => 'beverages',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint', 'primary_key' => true],
                                ['name' => 'name', 'type' => 'varchar(120)'],
                                ['name' => 'base_price', 'type' => 'decimal(10,2)'],
                            ],
                        ],
                        [
                            'name' => 'orders',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint', 'primary_key' => true],
                                ['name' => 'customer_id', 'type' => 'bigint', 'foreign_key' => 'customers.id', 'nullable' => true],
                                ['name' => 'status', 'type' => 'varchar(32)'],
                                ['name' => 'placed_at', 'type' => 'timestamp'],
                            ],
                        ],
                        [
                            'name' => 'order_items',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint', 'primary_key' => true],
                                ['name' => 'order_id', 'type' => 'bigint', 'foreign_key' => 'orders.id'],
                                ['name' => 'beverage_id', 'type' => 'bigint', 'foreign_key' => 'beverages.id'],
                                ['name' => 'quantity', 'type' => 'unsignedInt'],
                                ['name' => 'unit_price', 'type' => 'decimal(10,2)'],
                            ],
                        ],
                        [
                            'name' => 'payments',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint', 'primary_key' => true],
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
                        'description' => 'Копирование текущей цены напитка в order_items без сохранения unit_price на момент покупки приводит к расхождению цен после изменения меню.',
                        'severity' => 'high',
                    ],
                    [
                        'id' => 'orphan_payment',
                        'type' => 'missing_constraint',
                        'description' => 'Платёж без существующего заказа невозможен. Добавьте внешний ключ на payments.order_id.',
                        'severity' => 'medium',
                    ],
                    [
                        'id' => 'total_mismatch',
                        'type' => 'aggregate_trap',
                        'description' => 'Не храните дублирующую сумму заказа, если она не вычисляется и не защищена. Суммируйте order_items.',
                        'severity' => 'low',
                    ],
                ],
            ]
        );
    }
}
