<?php

namespace App\Http\Controllers;

use App\Models\WheelSpin;
use App\Services\WheelService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

class WheelController extends Controller
{
    public function __construct(private readonly WheelService $wheel) {}

    public function index(Request $request): Response
    {
        $user = $request->user();

        $history = $user->wheelSpins()
            ->latest()
            ->take(6)
            ->get()
            ->map(fn (WheelSpin $spin): array => [
                'id' => $spin->id,
                'label' => $spin->prize_label,
                'type' => $spin->prize_type,
                'rarity' => $spin->rarity,
                'created_at' => $spin->created_at?->toIso8601String(),
            ]);

        return Inertia::render('Wheel', [
            'segments' => collect($this->wheel->segments())
                ->map(fn (array $segment): array => [
                    'key' => $segment['key'],
                    'label' => $segment['label'],
                    'type' => $segment['type'],
                    'rarity' => $segment['rarity'],
                    'color' => $segment['color'] ?? '#123044',
                ])
                ->values(),
            'cost' => $this->wheel->costFor($user),
            'balance' => (float) $user->balance,
            'history' => $history,
            'pity' => [
                'remaining' => max(0, (int) config('economy.wheel_pity.main', 12) - (int) $user->wheel_pity),
                'threshold' => (int) config('economy.wheel_pity.main', 12),
            ],
        ]);
    }

    public function spin(Request $request): JsonResponse
    {
        try {
            $result = $this->wheel->spin($request->user());
        } catch (RuntimeException $exception) {
            return response()->json(['error' => $exception->getMessage()], 422);
        }

        return response()->json($result);
    }
}
