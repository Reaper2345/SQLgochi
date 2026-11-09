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
        $this->call(PetSkinSeeder::class);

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
                'title' => 'City Library: Lending System',
            ],
            [
                'description' => 'Model a lending system for the central library. Readers borrow copies of books, and every loan must keep a complete history.',
                'reward' => 450.00,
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
                        'description' => 'Deleting a reader must not erase their loan history. Use ON DELETE RESTRICT for loans.reader_id.',
                        'severity' => 'high',
                    ],
                    [
                        'id' => 'book_vs_copy',
                        'type' => 'normalization_slip',
                        'description' => 'A physical copy is a separate entity from a title. Loans must reference book_copies, not books.',
                        'severity' => 'medium',
                    ],
                ],
            ]
        );

        Order::updateOrCreate(
            [
                'user_id' => $testUsers[1]->id,
                'title' => 'Coffee Shop: Daily Orders',
            ],
            [
                'description' => 'Design the schema for a coffee shop that tracks beverages, modifiers, orders and payments. Keep the payment history immutable.',
                'reward' => 900.00,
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
                        'description' => 'Copying the current beverage price into order_items without keeping unit_price at purchase time causes price drift after menu changes.',
                        'severity' => 'high',
                    ],
                    [
                        'id' => 'orphan_payment',
                        'type' => 'missing_constraint',
                        'description' => 'A payment without a valid order must be impossible. Enforce a foreign key on payments.order_id.',
                        'severity' => 'medium',
                    ],
                    [
                        'id' => 'total_mismatch',
                        'type' => 'aggregate_trap',
                        'description' => 'Do not store a duplicated order total unless it is derived and protected. Sum order_items instead.',
                        'severity' => 'low',
                    ],
                ],
            ]
        );
    }
}
