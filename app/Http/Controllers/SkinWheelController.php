<?php

namespace App\Http\Controllers;

use App\Models\PetSkin;
use App\Services\SkinWheelService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

class SkinWheelController extends Controller
{
    public function index(Request $request, SkinWheelService $wheel): Response
    {
        $user = $request->user();

        $prizes = $wheel->prizes();
        $skins = PetSkin::whereIn('id', $prizes->pluck('prize_id'))->get()->keyBy('id');
        $owned = $user->skins()->pluck('pet_skins.id')->all();

        return Inertia::render('Wheel/Skins', [
            'prizes' => $prizes->map(function ($prize) use ($skins, $owned) {
                $skin = $skins->get($prize->prize_id);

                return [
                    'id' => $prize->id,
                    'name' => $skin?->name ?? 'Неизвестный скин',
                    'slot' => $skin?->type ?? 'accessory',
                    'rarity' => $skin?->rarity ?? 'common',
                    'weight' => $prize->weight,
                    'owned' => in_array($prize->prize_id, $owned, true),
                ];
            })->values(),
            'cost' => $wheel->costFor($user),
            'balance' => (float) $user->balance,
            'pity' => [
                'remaining' => max(0, (int) config('economy.wheel_pity.skins', 10) - (int) $user->skins_wheel_pity),
                'threshold' => (int) config('economy.wheel_pity.skins', 10),
            ],
        ]);
    }

    public function spin(Request $request, SkinWheelService $wheel): RedirectResponse
    {
        try {
            $result = $wheel->spin($request->user());
        } catch (RuntimeException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        $skin = $result['skin'];
        $duplicate = (bool) ($result['duplicate'] ?? false);

        return back()->with(
            'success',
            $duplicate
                ? "Скин «{$skin->name}» уже был — стоимость прокрутки возвращена."
                : "Выпал скин «{$skin->name}» ({$skin->rarity}) — он уже в гардеробе.",
        );
    }
}
