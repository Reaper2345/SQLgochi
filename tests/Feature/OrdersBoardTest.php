<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class OrdersBoardTest extends TestCase
{
    use DatabaseTransactions;

    private function user(): User
    {
        $user = User::create([
            'name' => 'Board '.uniqid(),
            'email' => 'board.'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    private function order(string $title, string $difficulty = 'easy', string $status = 'pending'): Order
    {
        return Order::create([
            'title' => $title,
            'description' => 'Бриф для проверки доски.',
            'reward' => 800,
            'target_schema' => ['tables' => []],
            'trap_blocks' => [],
            'status' => $status,
            'difficulty' => $difficulty,
        ]);
    }

    public function test_orders_page_is_paginated(): void
    {
        $this->actingAs($this->user())
            ->get('/orders')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Orders')
                ->has('orders.data')
                ->has('orders.links')
                ->has('filters')
                ->where('filters.q', ''));
    }

    public function test_search_filters_orders_on_the_server(): void
    {
        $needle = 'УникальныйБриф'.uniqid();
        $this->order($needle);
        $this->order('Другой заказ '.uniqid());

        $this->actingAs($this->user())
            ->get('/orders?q='.urlencode($needle))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('orders.total', 1)
                ->where('orders.data.0.title', $needle));
    }

    public function test_difficulty_filter_is_applied(): void
    {
        $this->order('СложныйБриф'.uniqid(), 'hard');

        $this->actingAs($this->user())
            ->get('/orders?difficulty=hard')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('filters.difficulty', 'hard')
                ->where('orders.data', fn ($rows): bool => collect($rows)->every(fn ($row): bool => $row['difficulty'] === 'hard')));
    }
}
