<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\AdminLogService;
use App\Services\SandboxService;
use App\Services\SchemaStructureValidator;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class OrderAdminController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Admin/Orders', [
            'orders' => Order::with('user:id,name')
                ->latest()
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
                    'target_schema' => $order->target_schema,
                    'trap_blocks' => $order->trap_blocks ?? [],
                    'created_at' => $order->created_at?->toIso8601String(),
                ])->values(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);

        $order = Order::create($data + ['status' => 'pending']);

        app(AdminLogService::class)->record(
            $request->user(),
            'order.created',
            "Создан заказ «{$order->title}».",
            'order',
            $order->id,
            ['difficulty' => $order->difficulty, 'reward' => $order->reward],
        );

        return back()->with('success', 'Заказ создан.');
    }

    public function update(Request $request, Order $order): RedirectResponse
    {
        if (in_array($order->status, ['in_progress', 'ready_for_queries', 'completed'], true)) {
            return back()->with('error', 'Нельзя менять заказ, который уже выполняется или завершён.');
        }

        $data = $this->validated($request);

        $order->update($data);

        app(AdminLogService::class)->record(
            $request->user(),
            'order.updated',
            "Изменён заказ «{$order->title}».",
            'order',
            $order->id,
        );

        return back()->with('success', 'Заказ обновлён.');
    }

    public function destroy(Order $order): RedirectResponse
    {
        if (in_array($order->status, ['in_progress', 'ready_for_queries', 'completed'], true)) {
            return back()->with('error', 'Нельзя удалить заказ, который выполняется или уже завершён.');
        }

        $sandboxes = collect();

        if (is_string($order->sandbox_schema) && $order->sandbox_schema !== '') {
            $sandboxes->push($order->sandbox_schema);
        }

        if ($order->is_competitive) {
            $sandboxes = $sandboxes->merge(
                $order->attempts()
                    ->whereNotNull('sandbox_schema')
                    ->pluck('sandbox_schema'),
            );
        }

        $order->delete();

        foreach ($sandboxes->filter()->unique() as $sandbox) {
            try {
                app(SandboxService::class)->drop($sandbox);
            } catch (\Throwable) {
                // The order is already gone; cleanup is best-effort.
            }
        }

        app(AdminLogService::class)->record(
            request()->user(),
            'order.deleted',
            "Удалён заказ «{$order->title}».",
            'order',
            $order->id,
        );

        return back()->with('success', 'Заказ удалён.');
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request): array
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'description' => ['required', 'string', 'max:3000'],
            'reward' => ['required', 'numeric', 'decimal:0,2', 'min:1', 'max:1000000'],
            'difficulty' => ['required', Rule::in(['easy', 'hard'])],
            'status' => ['sometimes', Rule::in(['pending', 'in_progress', 'ready_for_queries', 'completed', 'failed'])],
            'target_schema' => ['required', 'string', 'max:200000'],
            'trap_blocks' => ['nullable', 'string'],
        ], [
            'title.required' => 'Укажите название заказа.',
            'description.required' => 'Добавьте бриф для игрока.',
            'target_schema.required' => 'Нужна целевая схема (JSON).',
        ]);

        $schema = json_decode($data['target_schema'], true);

        if (! is_array($schema) || ! isset($schema['tables']) || ! is_array($schema['tables'])) {
            throw ValidationException::withMessages([
                'target_schema' => 'JSON схемы должен содержать массив tables.',
            ]);
        }

        $structureErrors = app(SchemaStructureValidator::class)->validateTargetSchema($schema);

        if ($structureErrors !== []) {
            throw ValidationException::withMessages([
                'target_schema' => implode(' • ', $structureErrors),
            ]);
        }

        $traps = [];

        if (! empty($data['trap_blocks'])) {
            $traps = json_decode($data['trap_blocks'], true);

            if (! is_array($traps)) {
                throw ValidationException::withMessages([
                    'trap_blocks' => 'Ловушки должны быть JSON-массивом.',
                ]);
            }

            $trapIds = [];

            foreach ($traps as $index => $trap) {
                if (! is_array($trap)) {
                    throw ValidationException::withMessages([
                        'trap_blocks' => "Ловушка #{$index}: ожидался объект.",
                    ]);
                }

                $trapId = trim((string) ($trap['id'] ?? ''));

                if ($trapId === '') {
                    throw ValidationException::withMessages([
                        'trap_blocks' => "Ловушка #{$index}: не указан ID.",
                    ]);
                }

                if (isset($trapIds[$trapId])) {
                    throw ValidationException::withMessages([
                        'trap_blocks' => "Дубликат ID ловушки: {$trapId}",
                    ]);
                }

                $trapIds[$trapId] = true;
            }
        }

        $result = [
            'title' => $data['title'],
            'description' => $data['description'],
            'reward' => $data['reward'],
            'difficulty' => $data['difficulty'],
            'target_schema' => $schema,
            'trap_blocks' => $traps,
        ];

        if (isset($data['status'])) {
            $result['status'] = $data['status'];
        }

        return $result;
    }
}
