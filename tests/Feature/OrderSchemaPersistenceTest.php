<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use App\Services\SandboxService;
use App\Services\SchemaValidatorService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class OrderSchemaPersistenceTest extends TestCase
{
    use DatabaseTransactions;

    public function test_drag_relation_columns_use_the_existing_save_path(): void
    {
        $user = User::create([
            'name' => 'ER Tester',
            'email' => 'er-tester@example.com',
            'password' => 'password',
            'role' => 'user',
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        $order = Order::create([
            'user_id' => $user->id,
            'title' => 'Persistence order',
            'description' => 'Checks the save endpoint.',
            'reward' => 100,
            'difficulty' => 'easy',
            'status' => 'pending',
            'target_schema' => ['tables' => []],
            'trap_blocks' => [],
        ]);

        $this->mock(SchemaValidatorService::class, function ($mock): void {
            $mock->shouldReceive('validate')->once()->andReturn(true);
        });

        $this->mock(SandboxService::class, function ($mock): void {
            $mock->shouldReceive('provision')->once()->andReturn('sandbox_test');
        });

        $edge = [
            'id' => 'edge-test',
            'source' => 'authors',
            'target' => 'books',
            'relation' => '1:N',
            'source_column' => 'id',
            'target_column' => 'author_id',
        ];

        $response = $this->actingAs($user)->post("/orders/{$order->id}/save", [
            'schema' => [
                'nodes' => [
                    [
                        'id' => 'authors',
                        'table' => 'authors',
                        'columns' => [['name' => 'id', 'type' => 'bigint']],
                        'position' => ['x' => 0, 'y' => 0],
                    ],
                    [
                        'id' => 'books',
                        'table' => 'books',
                        'columns' => [
                            ['name' => 'id', 'type' => 'bigint'],
                            ['name' => 'author_id', 'type' => 'bigint'],
                        ],
                        'position' => ['x' => 320, 'y' => 0],
                    ],
                ],
                'edges' => [$edge],
            ],
        ]);

        $response->assertRedirect(route('orders.terminal', $order));

        $stored = json_decode(
            (string) DB::table('orders')->where('id', $order->id)->value('user_schema'),
            true,
        );

        $this->assertSame([$edge], $stored['edges']);
        $this->assertSame(
            ['id', 'source', 'target', 'relation', 'source_column', 'target_column'],
            array_keys($stored['edges'][0]),
        );
    }
}
