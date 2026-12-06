<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BannedController extends Controller
{
    public function __invoke(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        if ($user === null) {
            return redirect()->route('login');
        }

        if (! $user->is_banned) {
            return redirect()->route('dashboard');
        }

        return Inertia::render('Banned', [
            'name' => $user->name,
            'reason' => $user->ban_reason,
            'contact' => [
                'label' => '@XIVIVIDE_PromptEngineering',
                'url' => 'https://t.me/XIVIVIDE_PromptEngineering',
            ],
        ]);
    }
}
