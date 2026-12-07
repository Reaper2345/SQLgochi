<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\SeasonService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LeaderboardController extends Controller
{
    public function __invoke(Request $request, SeasonService $season): Response
    {
        $leaders = User::query()
            ->where('is_banned', false)
            ->orderByDesc('balance')
            ->limit(5)
            ->get(['id', 'name', 'avatar_path', 'balance'])
            ->map(fn (User $user): array => [
                'id' => $user->id,
                'name' => $user->name,
                'balance' => (float) $user->balance,
                'avatar_url' => $user->avatar_url,
            ]);

        $user = $request->user();

        return Inertia::render('Leaderboard', [
            'leaders' => $leaders,
            'season' => [
                'label' => $season->label(),
                'starts_at' => $season->startsAt()->toIso8601String(),
                'ends_at' => $season->endsAt()->toIso8601String(),
            ],
            'seasonLeaders' => $season->leaders(10),
            'seasonHistory' => $season->history(3),
            'seasonMe' => $user === null ? null : $season->statsFor($user),
        ]);
    }
}
