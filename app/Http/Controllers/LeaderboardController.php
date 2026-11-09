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
            ->where('role', 'user')
            ->orderByDesc('balance')
            ->limit(5)
            ->get(['id', 'name', 'avatar_path', 'balance']);

        return Inertia::render('Leaderboard', [
            'leaders' => $leaders,
        ]);
    }
}
