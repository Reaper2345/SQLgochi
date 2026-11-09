<?php

namespace App\Http\Controllers;

use App\Models\PetSkin;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();

        $accents = collect(config('skins', []))
            ->mapWithKeys(fn (array $skin): array => [$skin['name'] => $skin['accent']]);

        $skin = $user->skins()->wherePivot('is_equipped', true)->first();

        return Inertia::render('Dashboard', [
            'pet' => $user->pet()->first(),
            'pets' => $user->pets()
                ->orderByDesc('is_active')
                ->orderBy('id')
                ->get(['id', 'name', 'type', 'hunger', 'happiness', 'level', 'experience', 'is_active', 'is_dead']),
            'equippedSkin' => $skin instanceof PetSkin ? [
                'id' => $skin->id,
                'name' => $skin->name,
                'type' => $skin->type,
                'accent' => $accents[$skin->name] ?? '#22d3ee',
            ] : null,
        ]);
    }
}
