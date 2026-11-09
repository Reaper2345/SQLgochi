<?php

namespace App\Http\Controllers;

use App\Models\User;
use Inertia\Inertia;
use Inertia\Response;

class LeaderboardController extends Controller
{
    public function __invoke(): Response
    {
        $leaders = User::query()
            ->orderByDesc('balance')
            ->limit(5)
            ->get(['id', 'name', 'avatar_path', 'balance'])
            ->map(fn (User $user): array => [
                'id' => $user->id,
                'name' => $user->name,
                'balance' => (float) $user->balance,
                'avatar_url' => $user->avatar_url,
            ]);

        return Inertia::render('Leaderboard', [
            'leaders' => $leaders,
        ]);
    }
}
