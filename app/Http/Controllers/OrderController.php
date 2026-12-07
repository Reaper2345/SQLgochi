<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\OrderAttempt;
use App\Services\CompetitiveOrderService;
use App\Services\DailyOrderService;
use App\Services\DailyTaskService;
use App\Services\SkillService;
use App\Services\SandboxService;
use App\Services\SchemaStructureValidator;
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
    public function index(Request $request, DailyOrderService $daily, CompetitiveOrderService $competitive): Response
    {
        $competitive->expireOpen();

        $dailyOrder = $daily->current();

        $filters = [
            'q' => trim((string) $request->query('q', '')),
            'difficulty' => in_array($request->query('difficulty'), ['easy', 'hard'], true) ? (string) $request->query('difficulty') : 'all',
            'status' => in_array($request->query('status'), ['pending', 'in_progress', 'ready_for_queries', 'completed', 'failed'], true) ? (string) $request->query('status') : 'all',
        ];

        $orders = Order::query()
            ->with('user:id,name')
            ->when($filters['q'] !== '', fn ($query) => $query->where(
                fn ($inner) => $inner
                    ->where('title', 'like', "%{$filters['q']}%")
                    ->orWhere('description', 'like', "%{$filters['q']}%"),
            ))
            ->when($filters['difficulty'] !== 'all', fn ($query) => $query->where('difficulty', $filters['difficulty']))
            ->when($filters['status'] !== 'all', fn ($query) => $query->where('status', $filters['status']))
            ->when($filters['status'] === 'all', fn ($query) => $query->where(function ($inner): void {
                $inner
                    ->where('is_competitive', false)
                    ->orWhere(fn ($urgent) => $urgent->where('is_competitive', true)->where('status', 'pending'))
                    ->orWhere(fn ($recent) => $recent
                        ->where('is_competitive', true)
                        ->where('status', 'completed')
                        ->where('updated_at', '>=', now()->subDay()));
            }))
            ->orderBy('id')
            ->paginate(10)
            ->withQueryString();

        $attempts = OrderAttempt::query()
            ->where('user_id', $request->user()->id)
            ->whereIn('order_id', $orders->getCollection()->pluck('id'))
            ->get()
            ->keyBy('order_id');

        $orders->through(function (Order $order) use ($request, $dailyOrder, $attempts, $competitive): array {
                $attempt = $attempts->get($order->id);
                $isCompetitive = (bool) $order->is_competitive;

                return [
                    'id' => $order->id,
                    'title' => $order->title,
                    'description' => $order->description,
                    'reward' => (float) $order->reward,
                    'difficulty' => $order->difficulty,
                    'status' => $order->status,
                    'owner' => $isCompetitive
                        ? ($order->status === 'completed' ? $order->user?->name : null)
                        : $order->user?->name,
                    'tables_count' => count($order->target_schema['tables'] ?? []),
                    'traps_count' => count($order->trap_blocks ?? []),
                    'is_mine' => $isCompetitive
                        ? ($attempt !== null || $order->user_id === $request->user()?->id)
                        : $order->user_id === $request->user()?->id,
                    'has_schema' => $isCompetitive
                        ? ($attempt?->user_schema !== null)
                        : $order->user_schema !== null,
                    'sandbox_ready' => $isCompetitive
                        ? ($attempt?->sandbox_schema !== null)
                        : $order->sandbox_schema !== null,
                    'is_daily' => $dailyOrder?->id === $order->id,
                    'is_competitive' => $isCompetitive,
                    'expires_at' => $order->expires_at?->toIso8601String(),
                    'attempted' => $attempt !== null,
                    'can_attempt' => $isCompetitive && $competitive->isOpen($order),
                ];
            });


        return Inertia::render('Orders', [
            'orders' => $orders,
            'filters' => $filters,
            'daily' => $dailyOrder === null ? null : [
                'id' => $dailyOrder->id,
                'title' => $dailyOrder->title,
                'reward' => (float) $dailyOrder->reward,
                'bonus_percent' => $daily->bonusPercent(),
                'bonus' => $daily->bonusFor($dailyOrder),
            ],
        ]);
    }

    /**
     * The ER-constructor for a single order.
     */
    public function build(Request $request, Order $order, CompetitiveOrderService $competitive): Response
    {
        $user = $request->user();

        if ($order->is_competitive) {
            $attempt = $user !== null ? $competitive->attemptFor($user, $order) : null;

            abort_if(
                ! $competitive->isOpen($order)
                    && ! ($order->status === 'completed' && $order->user_id === $user?->id)
                    && $user?->role !== 'admin',
                403,
                'Р­С‚РѕС‚ СЃСЂРѕС‡РЅС‹Р№ Р·Р°РєР°Р· СѓР¶Рµ Р·Р°РєСЂС‹С‚.',
            );
        } else {
            $attempt = null;

            abort_if(
                $order->user_id !== null && $order->user_id !== $user?->id && $user?->role !== 'admin',
                403,
                'Р­С‚РѕС‚ Р·Р°РєР°Р· РІС‹РїРѕР»РЅСЏРµС‚ РґСЂСѓРіРѕР№ Р°СЂС…РёС‚РµРєС‚РѕСЂ.',
            );
        }

        return Inertia::render('Orders/Builder', [
            'order' => [
                'id' => $order->id,
                'title' => $order->title,
                'description' => $order->description,
                'difficulty' => $order->difficulty,
                'reward' => (float) $order->reward,
                'status' => $order->status,
                'sandbox_schema' => $order->is_competitive ? $attempt?->sandbox_schema : $order->sandbox_schema,
                'target_schema' => $order->target_schema,
                'trap_blocks' => $order->trap_blocks ?? [],
                'user_schema' => $order->is_competitive ? $attempt?->user_schema : $order->user_schema,
                'is_competitive' => (bool) $order->is_competitive,
                'expires_at' => $order->expires_at?->toIso8601String(),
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
        $user = $request->user();

        abort_if(
            $order->user_id !== null && $order->user_id !== $user?->id && $user?->role !== 'admin',
            403,
            'Р В­РЎвЂљР С•РЎвЂљ Р В·Р В°Р С”Р В°Р В· Р Р†РЎвЂ№Р С—Р С•Р В»Р Р…РЎРЏР ВµРЎвЂљ Р Т‘РЎР‚РЎС“Р С–Р С•Р в„– Р В°РЎР‚РЎвЂ¦Р С‘РЎвЂљР ВµР С”РЎвЂљР С•РЎР‚.',
        );

        $validated = $request->validate([
            'schema' => ['required', 'array'],
            'schema.nodes' => ['present', 'array', 'max:64'],
            'schema.edges' => ['present', 'array', 'max:128'],
        ]);

        $structureErrors = app(SchemaStructureValidator::class)->validateUserSchema($validated['schema']);

        $result = $structureErrors !== []
            ? $structureErrors
            : $validator->validate(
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

        $user = $request->user();

        if ($order->status === 'completed') {
            return back()->with('error', 'Р В­РЎвЂљР С•РЎвЂљ Р В·Р В°Р С”Р В°Р В· РЎС“Р В¶Р Вµ РЎРѓР Т‘Р В°Р Р… РІР‚вЂќ Р С—Р С•Р Р†РЎвЂљР С•РЎР‚Р Р…Р С• Р С—Р С•Р В»РЎС“РЎвЂЎР С‘РЎвЂљРЎРЉ Р Р…Р В°Р С–РЎР‚Р В°Р Т‘РЎС“ Р Р…Р ВµР В»РЎРЉР В·РЎРЏ.');
        }

        if ($order->user_id !== null && $order->user_id !== $user->id && $user->role !== 'admin') {
            return back()->with('error', 'Р В­РЎвЂљР С•РЎвЂљ Р В·Р В°Р С”Р В°Р В· РЎС“Р В¶Р Вµ Р Р†РЎвЂ№Р С—Р С•Р В»Р Р…РЎРЏР ВµРЎвЂљ Р Т‘РЎР‚РЎС“Р С–Р С•Р в„– Р В°РЎР‚РЎвЂ¦Р С‘РЎвЂљР ВµР С”РЎвЂљР С•РЎР‚.');
        }

        $structureErrors = app(SchemaStructureValidator::class)->validateUserSchema($validated['schema']);

        if ($structureErrors !== []) {
            return back()
                ->withErrors(['schema' => implode(' РІР‚Сћ ', $structureErrors)])
                ->with('error', 'Р РЋРЎвЂ¦Р ВµР СР В° Р Р…Р Вµ Р С—РЎР‚Р С•РЎв‚¬Р В»Р В° Р С—РЎР‚Р С•Р Р†Р ВµРЎР‚Р С”РЎС“ РЎРѓРЎвЂљРЎР‚РЎС“Р С”РЎвЂљРЎС“РЎР‚РЎвЂ№.');
        }

        $nodeIds = array_column($validated['schema']['nodes'], 'id');

        Validator::make($validated, [
            'schema.edges.*.source' => ['in:'.implode(',', $nodeIds)],
            'schema.edges.*.target' => ['in:'.implode(',', $nodeIds)],
        ], [
            'schema.edges.*.source.in' => 'Р РЋР Р†РЎРЏР В·РЎРЉ РЎС“Р С”Р В°Р В·РЎвЂ№Р Р†Р В°Р ВµРЎвЂљ Р Р…Р В° РЎвЂљР В°Р В±Р В»Р С‘РЎвЂ РЎС“, Р С”Р С•РЎвЂљР С•РЎР‚Р С•Р в„– Р Р…Р ВµРЎвЂљ Р Р…Р В° РЎвЂ¦Р С•Р В»РЎРѓРЎвЂљР Вµ.',
            'schema.edges.*.target.in' => 'Р РЋР Р†РЎРЏР В·РЎРЉ РЎС“Р С”Р В°Р В·РЎвЂ№Р Р†Р В°Р ВµРЎвЂљ Р Р…Р В° РЎвЂљР В°Р В±Р В»Р С‘РЎвЂ РЎС“, Р С”Р С•РЎвЂљР С•РЎР‚Р С•Р в„– Р Р…Р ВµРЎвЂљ Р Р…Р В° РЎвЂ¦Р С•Р В»РЎРѓРЎвЂљР Вµ.',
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
                ->withErrors(['schema' => implode(' РІР‚Сћ ', $result)])
                ->with('error', 'Р РЋРЎвЂ¦Р ВµР СР В° Р Р…Р Вµ Р С—РЎР‚Р С•РЎв‚¬Р В»Р В° Р С—РЎР‚Р С•Р Р†Р ВµРЎР‚Р С”РЎС“. Р ВРЎРѓР С—РЎР‚Р В°Р Р†РЎРЉРЎвЂљР Вµ Р В·Р В°Р СР ВµРЎвЂЎР В°Р Р…Р С‘РЎРЏ Р С‘ Р С—Р С•Р С—РЎР‚Р С•Р В±РЎС“Р в„–РЎвЂљР Вµ РЎРѓР Р…Р С•Р Р†Р В°.');
        }

        // Р вЂ”Р В°Р С”РЎР‚Р ВµР С—Р В»РЎРЏР ВµР С Р В·Р В°Р С”Р В°Р В· РЎвЂљР С•Р В»РЎРЉР С”Р С• Р С—Р С•РЎРѓР В»Р Вµ РЎС“РЎРѓР С—Р ВµРЎв‚¬Р Р…Р С•Р в„– Р С—РЎР‚Р С•Р Р†Р ВµРЎР‚Р С”Р С‘ РЎРѓРЎвЂ¦Р ВµР СРЎвЂ№.
        if ($order->is_competitive) {
            if (! app(CompetitiveOrderService::class)->isOpen($order)) {
                return back()->with('error', 'РЎСЂРѕС‡РЅС‹Р№ Р·Р°РєР°Р· СѓР¶Рµ Р·Р°РєСЂС‹С‚ РёР»Рё РёСЃС‚С‘Рє.');
            }

            try {
                $sandboxSchema = $sandbox->provision($request->user(), $order, $schema);
            } catch (PDOException|\RuntimeException $exception) {
                return back()
                    ->withErrors(['schema' => 'РќРµ СѓРґР°Р»РѕСЃСЊ СЃРѕР·РґР°С‚СЊ sandbox: '.$exception->getMessage()])
                    ->with('error', 'Sandbox РЅРµ СЃРѕР·РґР°РЅ.');
            }

            $stillOpen = Order::query()
                ->whereKey($order->id)
                ->where('is_competitive', true)
                ->where('status', 'pending')
                ->whereNull('user_id')
                ->where('expires_at', '>', now())
                ->exists();

            if (! $stillOpen) {
                try {
                    $sandbox->drop($sandboxSchema);
                } catch (\Throwable) {
                    // Best-effort cleanup of a race-losing sandbox.
                }

                return back()->with('error', 'Срочный заказ уже закрыт или истёк.');
            }

            OrderAttempt::updateOrCreate(
                ['order_id' => $order->id, 'user_id' => $user->id],
                [
                    'user_schema' => $schema,
                    'sandbox_schema' => $sandboxSchema,
                    'status' => 'active',
                ],
            );

            return redirect()
                ->route('orders.terminal', $order)
                ->with('success', 'РџРѕРїС‹С‚РєР° РїСЂРёРЅСЏС‚Р°! Sandbox РіРѕС‚РѕРІ вЂ” СѓСЃРїРµР№С‚Рµ СЃРґР°С‚СЊ Р·Р°РєР°Р· РїРµСЂРІС‹Рј.');
        }

        $claimed = Order::whereKey($order->id)
            ->where(fn ($query) => $query->whereNull('user_id')->orWhere('user_id', $user->id))
            ->update(['user_id' => $user->id]);

        if ($claimed === 0 && $user->role !== 'admin' && $order->user_id !== $user->id) {
            return back()->with('error', 'Р­С‚РѕС‚ Р·Р°РєР°Р· СѓР¶Рµ РІР·СЏР» РґСЂСѓРіРѕР№ Р°СЂС…РёС‚РµРєС‚РѕСЂ.');
        }

        try {
            $sandboxSchema = $sandbox->provision($request->user(), $order, $schema);
        } catch (PDOException|\RuntimeException $exception) {
            return back()
                ->withErrors(['schema' => 'РќРµ СѓРґР°Р»РѕСЃСЊ СЃРѕР·РґР°С‚СЊ sandbox: '.$exception->getMessage()])
                ->with('error', 'Sandbox РЅРµ СЃРѕР·РґР°РЅ.');
        }

        $order->forceFill([
            'user_id' => $order->user_id ?? $request->user()->id,
            'user_schema' => $schema,
            'sandbox_schema' => $sandboxSchema,
            'status' => 'ready_for_queries',
        ])->save();

        return redirect()
            ->route('orders.terminal', $order)
            ->with('success', 'Р РЋРЎвЂ¦Р ВµР СР В° Р С—РЎР‚Р С‘Р Р…РЎРЏРЎвЂљР В°! Sandbox Р С–Р С•РЎвЂљР С•Р Р† РІР‚вЂќ Р С—Р С‘РЎв‚¬Р С‘РЎвЂљР Вµ Р В·Р В°Р С—РЎР‚Р С•РЎРѓРЎвЂ№.');
    }

    /**
     * Р ВР С–РЎР‚Р С•Р С” Р Р†Р С•Р В·Р Р†РЎР‚Р В°РЎвЂ°Р В°Р ВµРЎвЂљ Р В·Р В°Р С”Р В°Р В· Р Р…Р В° Р Т‘Р С•РЎРѓР С”РЎС“, Р ВµРЎРѓР В»Р С‘ Р С—Р ВµРЎР‚Р ВµР Т‘РЎС“Р СР В°Р В».
     */
    public function abandon(Request $request, Order $order, SandboxService $sandbox): RedirectResponse
    {
        $user = $request->user();

        if ($order->is_competitive) {
            $attempt = app(CompetitiveOrderService::class)->attemptFor($user, $order);

            abort_if($attempt === null, 403);
            abort_if($order->status === 'completed', 403);

            $schema = $attempt->sandbox_schema;
            $attempt->delete();

            if (is_string($schema) && $schema !== '') {
                try {
                    $sandbox->drop($schema);
                } catch (\Throwable $exception) {
                    Log::warning('Competitive sandbox cleanup failed', [
                        'schema' => $schema,
                        'reason' => $exception->getMessage(),
                    ]);
                }
            }

            return redirect()->route('orders.index')->with('success', 'РџРѕРїС‹С‚РєР° СЃРЅСЏС‚Р°. Р—Р°РєР°Р· РѕСЃС‚Р°Р»СЃСЏ РѕС‚РєСЂС‹С‚ РґР»СЏ РґСЂСѓРіРёС… РёРіСЂРѕРєРѕРІ.');
        }

        abort_unless($order->user_id === $user->id, 403);

        if ($order->status === 'completed') {
            return back()->with('error', 'РЎРґР°РЅРЅС‹Р№ Р·Р°РєР°Р· СѓР¶Рµ РЅРµР»СЊР·СЏ РІРµСЂРЅСѓС‚СЊ.');
        }

        $schema = $order->sandbox_schema;

        $order->forceFill([
            'user_id' => null,
            'user_schema' => null,
            'sandbox_schema' => null,
            'status' => 'pending',
        ])->save();

        if (is_string($schema) && $schema !== '') {
            try {
                $sandbox->drop($schema);
            } catch (\Throwable $exception) {
                Log::warning('Abandon sandbox cleanup failed', [
                    'schema' => $schema,
                    'reason' => $exception->getMessage(),
                ]);
            }
        }

        return redirect()->route('orders.index')->with('success', 'Р—Р°РєР°Р· РІРѕР·РІСЂР°С‰С‘РЅ РЅР° РґРѕСЃРєСѓ.');
    }

    /**
     * The SQL terminal bound to the player's sandbox.
     */
    public function terminal(Request $request, Order $order, CompetitiveOrderService $competitive): Response|RedirectResponse
    {
        $user = $request->user();
        $attempt = null;

        if ($order->is_competitive && $order->status === 'completed') {
            return redirect()
                ->route('orders.index')
                ->with('success', 'Этот срочный заказ уже выполнен. Награда досталась первому участнику.');
        }

        if ($order->is_competitive) {
            $attempt = $user !== null ? $competitive->attemptFor($user, $order) : null;

            abort_if(
                $attempt === null && $user?->role !== 'admin',
                403,
                'РЎРЅР°С‡Р°Р»Р° РїРѕСЃС‚СЂРѕР№С‚Рµ СЃС…РµРјСѓ РґР»СЏ СЌС‚РѕРіРѕ СЃСЂРѕС‡РЅРѕРіРѕ Р·Р°РєР°Р·Р°.',
            );
        } else {
            abort_unless($order->user_id === $user->id, 403);
        }

        $sandboxSchema = $order->is_competitive ? $attempt?->sandbox_schema : $order->sandbox_schema;

        if ($sandboxSchema === null) {
            return redirect()
                ->route('orders.build', $order)
                ->with('error', 'РЎРЅР°С‡Р°Р»Р° СЃРѕР±РµСЂРёС‚Рµ Рё СЃРѕС…СЂР°РЅРёС‚Рµ СЃС…РµРјСѓ вЂ” sandbox РµС‰С‘ РЅРµ СЃРѕР·РґР°РЅ.');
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
                'user_schema' => $order->is_competitive ? $attempt?->user_schema : $order->user_schema,
                'is_competitive' => (bool) $order->is_competitive,
                'expires_at' => $order->expires_at?->toIso8601String(),
            ],
            'sandbox' => $sandboxSchema,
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
        CompetitiveOrderService $competitive,
    ): JsonResponse {
        $user = $request->user();
        $attempt = null;

        if ($order->is_competitive) {
            $attempt = $competitive->attemptFor($user, $order);

            abort_if($attempt === null && $user->role !== 'admin', 403);
        } else {
            abort_unless($order->user_id === $user->id || $user->role === 'admin', 403);
        }

        $sandboxSchema = $order->is_competitive ? $attempt?->sandbox_schema : $order->sandbox_schema;

        $data = $request->validate([
            'sql' => ['required', 'string', 'max:20000'],
        ]);

        if ($sandboxSchema === null) {
            return response()->json([
                'error' => 'Sandbox РµС‰С‘ РЅРµ СЃРѕР·РґР°РЅ. РЎРѕС…СЂР°РЅРёС‚Рµ СЃС…РµРјСѓ РІ РєРѕРЅСЃС‚СЂСѓРєС‚РѕСЂРµ.',
            ], 422);
        }

        $blocked = $guard->check($data['sql']);

        if ($blocked !== null) {
            return response()->json(['error' => $blocked], 422);
        }

        try {
            $result = $sandbox->query($sandboxSchema, $data['sql']);
        } catch (PDOException $exception) {
            return response()->json(['error' => $exception->getMessage()], 422);
        } catch (\RuntimeException $exception) {
            return response()->json(['error' => $exception->getMessage()], 422);
        }

        if (! $order->is_competitive && preg_match('/^\s*select\b/i', $data['sql'])) {
            app(DailyTaskService::class)->complete($user, 'clean_query');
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
        DailyOrderService $daily,
        SkillService $skills,
        CompetitiveOrderService $competitive,
    ): RedirectResponse {
        if ($order->is_competitive) {
            return $this->completeCompetitive($request, $order, $sandbox, $skills, $competitive);
        }

        return $this->completeNormal($request, $order, $sandbox, $daily, $skills);
    }

    private function completeNormal(
        Request $request,
        Order $order,
        SandboxService $sandbox,
        DailyOrderService $daily,
        SkillService $skills,
    ): RedirectResponse {
        $user = $request->user();

        abort_unless($order->user_id === $user->id, 403);

        if ($order->status !== 'ready_for_queries') {
            return back()->with('error', 'Р—Р°РєР°Р· РµС‰С‘ РЅРµ РіРѕС‚РѕРІ Рє СЃРґР°С‡Рµ: СЃРЅР°С‡Р°Р»Р° СЃРѕС…СЂР°РЅРёС‚Рµ РєРѕСЂСЂРµРєС‚РЅСѓСЋ СЃС…РµРјСѓ.');
        }

        $bonus = $daily->bonusFor($order);
        $rewardBoost = $skills->effect($user, 'reward_boost');
        $reward = round(((float) $order->reward + $bonus) * (1 + $rewardBoost), 2);
        $xp = (int) round(50 * (1 + $skills->effect($user, 'xp_boost')));
        $sandboxSchema = $order->sandbox_schema;

        $paid = DB::transaction(function () use ($order, $user, $reward, $xp): bool {
            $locked = Order::query()->lockForUpdate()->find($order->id);

            if ($locked === null || $locked->status !== 'ready_for_queries') {
                return false;
            }

            $locked->forceFill([
                'status' => 'completed',
                'sandbox_schema' => null,
            ])->save();

            $user->increment('balance', $reward);

            $pet = $user->pet()->first();

            if ($pet !== null) {
                $pet->gainExperience($xp);
                $pet->save();
            }

            return true;
        });

        if (! $paid) {
            return back()->with('error', 'Р—Р°РєР°Р· СѓР¶Рµ СЃРґР°РЅ РёР»Рё РµС‰С‘ РЅРµ РіРѕС‚РѕРІ Рє СЃРґР°С‡Рµ.');
        }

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

        app(DailyTaskService::class)->complete($request->user(), 'order');

        return redirect()
            ->route('dashboard')
            ->with('success', $bonus > 0
                ? 'Р—Р°РєР°Р· СЃРґР°РЅ! РќР°РіСЂР°РґР° '.number_format($reward, 2, '.', '').' ВҐ (РІРєР»СЋС‡Р°СЏ Р±РѕРЅСѓСЃ Р·Р°РєР°Р·Р° РґРЅСЏ '.number_format($bonus, 2, '.', '').' ВҐ).'
                : 'Р—Р°РєР°Р· СЃРґР°РЅ! Р’С‹ РїРѕР»СѓС‡РёР»Рё '.number_format($reward, 2, '.', '').' ВҐ.');
    }

    private function completeCompetitive(
        Request $request,
        Order $order,
        SandboxService $sandbox,
        SkillService $skills,
        CompetitiveOrderService $competitive,
    ): RedirectResponse {
        $user = $request->user();
        $attempt = $competitive->attemptFor($user, $order);

        if ($attempt === null) {
            return back()->with('error', 'РЎРЅР°С‡Р°Р»Р° РїРѕСЃС‚СЂРѕР№С‚Рµ СЃС…РµРјСѓ РґР»СЏ СЌС‚РѕРіРѕ СЃСЂРѕС‡РЅРѕРіРѕ Р·Р°РєР°Р·Р°.');
        }

        if (! $competitive->isOpen($order)) {
            return back()->with('error', 'Р—Р°РєР°Р· СѓР¶Рµ РІС‹РїРѕР»РЅРµРЅ РґСЂСѓРіРёРј СѓС‡Р°СЃС‚РЅРёРєРѕРј РёР»Рё РёСЃС‚С‘Рє.');
        }

        if (! is_string($attempt->sandbox_schema) || $attempt->sandbox_schema === '') {
            return back()->with('error', 'Сначала сохраните схему и создайте sandbox.');
        }

        $reward = round((float) $order->reward * (1 + $skills->effect($user, 'reward_boost')), 2);
        $xp = (int) round(50 * (1 + $skills->effect($user, 'xp_boost')));

        $result = DB::transaction(function () use ($order, $user, $reward, $xp): ?array {
            $locked = Order::query()->lockForUpdate()->find($order->id);

            if ($locked === null || ! $locked->is_competitive || $locked->status !== 'pending' || $locked->user_id !== null) {
                return null;
            }

            if ($locked->expires_at === null || $locked->expires_at->isPast()) {
                return null;
            }

            $lockedAttempt = OrderAttempt::query()
                ->where('order_id', $locked->id)
                ->where('user_id', $user->id)
                ->lockForUpdate()
                ->first();

            if ($lockedAttempt === null) {
                return null;
            }

            $others = OrderAttempt::query()
                ->where('order_id', $locked->id)
                ->where('user_id', '!=', $user->id)
                ->whereIn('status', ['active', 'completed'])
                ->get();

            $sandboxes = $others
                ->pluck('sandbox_schema')
                ->filter(fn ($schema): bool => is_string($schema) && $schema !== '')
                ->values()
                ->all();

            if (is_string($lockedAttempt->sandbox_schema) && $lockedAttempt->sandbox_schema !== '') {
                $sandboxes[] = $lockedAttempt->sandbox_schema;
            }

            $locked->forceFill([
                'status' => 'completed',
                'user_id' => $user->id,
                'user_schema' => $lockedAttempt->user_schema,
                'sandbox_schema' => $lockedAttempt->sandbox_schema,
            ])->save();

            $lockedAttempt->forceFill(['status' => 'completed'])->save();

            OrderAttempt::query()
                ->where('order_id', $locked->id)
                ->where('user_id', '!=', $user->id)
                ->where('status', 'active')
                ->update(['status' => 'lost', 'sandbox_schema' => null]);

            $user->increment('balance', $reward);

            $pet = $user->pet()->first();

            if ($pet !== null) {
                $pet->gainExperience($xp);
                $pet->save();
            }

            return ['sandboxes' => array_values(array_unique($sandboxes))];
        });

        if ($result === null) {
            return back()->with('error', 'Р—Р°РєР°Р· СѓР¶Рµ РІС‹РїРѕР»РЅРµРЅ РґСЂСѓРіРёРј СѓС‡Р°СЃС‚РЅРёРєРѕРј РёР»Рё РёСЃС‚С‘Рє.');
        }

        foreach ($result['sandboxes'] as $schema) {
            try {
                $sandbox->drop($schema);
            } catch (\Throwable $exception) {
                Log::warning('Competitive sandbox cleanup failed', [
                    'schema' => $schema,
                    'reason' => $exception->getMessage(),
                ]);
            }
        }

        Order::query()->whereKey($order->id)->update(['sandbox_schema' => null]);

        return redirect()
            ->route('orders.index')
            ->with('success', 'Р’С‹ РїРµСЂРІС‹Р№! РЎСЂРѕС‡РЅС‹Р№ Р·Р°РєР°Р· СЃРґР°РЅ, РЅР°РіСЂР°РґР° '.number_format($reward, 2, '.', '').' ВҐ Р·Р°С‡РёСЃР»РµРЅР°.');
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
            ['label' => 'Р СџР С•Р С”Р В°Р В·Р В°РЎвЂљРЎРЉ РЎРѓРЎвЂљРЎР‚Р С•Р С”Р С‘', 'sql' => "SELECT * FROM {$table};"],
            ['label' => 'Р вЂќР С•Р В±Р В°Р Р†Р С‘РЎвЂљРЎРЉ РЎРѓРЎвЂљРЎР‚Р С•Р С”РЎС“', 'sql' => "INSERT INTO {$table} ({$column}) VALUES ('Test');"],
            ['label' => 'Р СџР С•РЎРѓР В»Р ВµР Т‘Р Р…Р С‘Р Вµ Р В·Р В°Р С—Р С‘РЎРѓР С‘', 'sql' => "SELECT * FROM {$table} ORDER BY id DESC LIMIT 5;"],
        ];

        return $examples;
    }
}


