<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Services\SandboxService;
use App\Services\SchemaValidatorService;
use App\Services\SqlGuardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Inertia\Inertia;
use Inertia\Response;
use PDOException;

class OrderController extends Controller
{
    /**
     * The contract board: every order available to work on.
     */
    public function index(Request $request): Response
    {
        $orders = Order::query()
            ->with('user:id,name')
            ->orderBy('id')
            ->get()
            ->map(fn (Order $order): array => [
                'id' => $order->id,
                'title' => $order->title,
                'description' => $order->description,
                'reward' => (float) $order->reward,
                'difficulty' => $order->difficulty,
                'status' => $order->status,
                'owner' => $order->user?->name,
                'tables_count' => count($order->target_schema['tables'] ?? []),
                'traps_count' => count($order->trap_blocks ?? []),
                'has_schema' => $order->user_schema !== null,
                'sandbox_ready' => $order->sandbox_schema !== null,
            ]);

        return Inertia::render('Orders', [
            'orders' => $orders,
        ]);
    }

    /**
     * The ER-constructor for a single order.
     */
    public function build(Order $order): Response
    {
        return Inertia::render('Orders/Builder', [
            'order' => [
                'id' => $order->id,
                'title' => $order->title,
                'description' => $order->description,
                'difficulty' => $order->difficulty,
                'reward' => (float) $order->reward,
                'status' => $order->status,
                'sandbox_schema' => $order->sandbox_schema,
                'target_schema' => $order->target_schema,
                'trap_blocks' => $order->trap_blocks ?? [],
                'user_schema' => $order->user_schema,
            ],
        ]);
    }

    /**
     * Debounced validation for the live ER canvas. Returns the existing
     * SchemaValidatorService errors without provisioning a sandbox.
     */
    public function validateSchema(
        Request $request,
        Order $order,
        SchemaValidatorService $validator,
    ): JsonResponse {
        $validated = $request->validate([
            'schema' => ['required', 'array'],
            'schema.nodes' => ['present', 'array', 'max:64'],
            'schema.edges' => ['present', 'array', 'max:128'],
        ]);

        $result = $validator->validate(
            $validated['schema'],
            $order->target_schema ?? [],
            $order->trap_blocks ?? [],
        );

        return response()->json([
            'valid' => $result === true,
            'errors' => $result === true ? [] : $result,
        ]);
    }

    /**
     * Validate the diagram, build the sandbox and hand the player a terminal.
     */
    public function save(
        Request $request,
        Order $order,
        SchemaValidatorService $validator,
        SandboxService $sandbox,
    ): RedirectResponse {
        $validated = $request->validate([
            'schema' => ['required', 'array'],
            'schema.nodes' => ['required', 'array', 'max:64'],
            'schema.nodes.*.id' => ['required', 'string', 'max:64'],
            'schema.nodes.*.table' => ['required', 'string', 'max:120'],
            'schema.nodes.*.columns' => ['nullable', 'array', 'max:64'],
            'schema.nodes.*.columns.*.name' => ['required', 'string', 'max:120'],
            'schema.nodes.*.columns.*.type' => ['nullable', 'string', 'max:64'],
            'schema.nodes.*.position' => ['nullable', 'array'],
            'schema.nodes.*.position.x' => ['nullable', 'numeric'],
            'schema.nodes.*.position.y' => ['nullable', 'numeric'],
            'schema.edges' => ['required', 'array', 'max:128'],
            'schema.edges.*.id' => ['nullable', 'string', 'max:64'],
            'schema.edges.*.source' => ['required', 'string', 'max:64'],
            'schema.edges.*.target' => ['required', 'string', 'max:64'],
            'schema.edges.*.relation' => ['required', 'string', 'in:1:1,1:N,M:N'],
            'schema.edges.*.source_column' => ['nullable', 'string', 'max:120'],
            'schema.edges.*.target_column' => ['nullable', 'string', 'max:120'],
            'schema.hardcore' => ['nullable', 'boolean'],
        ]);

        $nodeIds = array_column($validated['schema']['nodes'], 'id');

        Validator::make($validated, [
            'schema.edges.*.source' => ['in:'.implode(',', $nodeIds)],
            'schema.edges.*.target' => ['in:'.implode(',', $nodeIds)],
        ], [
            'schema.edges.*.source.in' => 'A relation points at a table that is not on the canvas.',
            'schema.edges.*.target.in' => 'A relation points at a table that is not on the canvas.',
        ])->validate();

        $schema = array_merge($validated['schema'], [
            'hardcore' => (bool) ($validated['schema']['hardcore'] ?? false),
            'saved_by' => $request->user()?->id,
            'saved_at' => now()->toIso8601String(),
        ]);

        $result = $validator->validate(
            $schema,
            $order->target_schema ?? [],
            $order->trap_blocks ?? [],
        );

        if ($result !== true) {
            return back()
                ->withErrors(['schema' => implode(' • ', $result)])
                ->with('error', 'Схема не прошла проверку. Исправьте замечания и попробуйте снова.');
        }

        try {
            $sandboxSchema = $sandbox->provision($request->user(), $order, $schema);
        } catch (PDOException $exception) {
            return back()
                ->withErrors(['schema' => 'Не удалось создать sandbox: '.$exception->getMessage()])
                ->with('error', 'Sandbox не создан.');
        }

        $order->forceFill([
            'user_schema' => $schema,
            'sandbox_schema' => $sandboxSchema,
            'status' => 'ready_for_queries',
        ])->save();

        return redirect()
            ->route('orders.terminal', $order)
            ->with('success', 'Схема принята! Sandbox готов — пишите запросы.');
    }

    /**
     * The SQL terminal bound to the player's sandbox.
     */
    public function terminal(Order $order): Response|RedirectResponse    {
        if ($order->sandbox_schema === null) {
            return redirect()
                ->route('orders.build', $order)
                ->with('error', 'Сначала соберите и сохраните схему — sandbox ещё не создан.');
        }

        return Inertia::render('Orders/Terminal', [
            'order' => [
                'id' => $order->id,
                'title' => $order->title,
                'description' => $order->description,
                'difficulty' => $order->difficulty,
                'reward' => (float) $order->reward,
                'status' => $order->status,
                'target_schema' => $order->target_schema,
                'user_schema' => $order->user_schema,
            ],
            'sandbox' => $order->sandbox_schema,
            'examples' => $this->exampleQueries($order),
        ]);
    }

    /**
     * Run one guarded statement against the sandbox.
     */
    public function query(
        Request $request,
        Order $order,
        SqlGuardService $guard,
        SandboxService $sandbox,
    ): JsonResponse {
        $data = $request->validate([
            'sql' => ['required', 'string', 'max:20000'],
        ]);

        if ($order->sandbox_schema === null) {
            return response()->json([
                'error' => 'Sandbox ещё не создан. Сохраните схему в конструкторе.',
            ], 422);
        }

        $blocked = $guard->check($data['sql']);

        if ($blocked !== null) {
            return response()->json(['error' => $blocked], 422);
        }

        try {
            $result = $sandbox->query($order->sandbox_schema, $data['sql']);
        } catch (PDOException $exception) {
            return response()->json(['error' => $exception->getMessage()], 422);
        } catch (\RuntimeException $exception) {
            return response()->json(['error' => $exception->getMessage()], 422);
        }

        return response()->json($result);
    }

    /**
     * Hand the contract in: pay the reward, feed the pet some XP, drop the sandbox.
     */
    public function complete(
        Request $request,
        Order $order,
        SandboxService $sandbox,
    ): RedirectResponse {
        $user = $request->user();

        abort_unless($order->user_id === $user->id || $user->role === 'admin', 403);

        if ($order->status !== 'ready_for_queries') {
            return back()->with('error', 'Заказ ещё не готов к сдаче: сначала сохраните корректную схему.');
        }

        $reward = (float) $order->reward;
        $sandboxSchema = $order->sandbox_schema;

        DB::transaction(function () use ($order, $user): void {
            $order->forceFill([
                'status' => 'completed',
                'sandbox_schema' => null,
            ])->save();

            $user->increment('balance', (float) $order->reward);

            $pet = $user->pet()->first();

            if ($pet !== null) {
                $pet->gainExperience(50);
                $pet->save();
            }
        });

        if (is_string($sandboxSchema) && $sandboxSchema !== '') {
            try {
                $sandbox->drop($sandboxSchema);
            } catch (\Throwable $exception) {
                Log::warning('Sandbox cleanup failed', [
                    'schema' => $sandboxSchema,
                    'reason' => $exception->getMessage(),
                ]);
            }
        }

        return redirect()
            ->route('dashboard')
            ->with('success', 'Заказ сдан! Вы получили '.number_format($reward, 2, '.', '').' ¥.');
    }

    /**
     * Starter queries shown next to the editor.
     *
     * @return array<int, array{label: string, sql: string}>
     */
    private function exampleQueries(Order $order): array
    {
        $tables = $order->target_schema['tables'] ?? [];
        $first = $tables[0] ?? null;

        if ($first === null) {
            return [];
        }

        $table = preg_replace('/[^a-z0-9_]/i', '_', strtolower((string) $first['name'])) ?? 'books';
        $column = null;

        foreach ($first['columns'] ?? [] as $candidate) {
            $name = (string) ($candidate['name'] ?? '');

            if ($name !== '' && $name !== 'id' && ! str_ends_with($name, '_id')) {
                $column = $name;

                break;
            }
        }

        $column ??= 'name';

        $examples = [
            ['label' => 'Показать строки', 'sql' => "SELECT * FROM {$table};"],
            ['label' => 'Добавить строку', 'sql' => "INSERT INTO {$table} ({$column}) VALUES ('Test');"],
            ['label' => 'Последние записи', 'sql' => "SELECT * FROM {$table} ORDER BY id DESC LIMIT 5;"],
        ];

        return $examples;
    }
}
