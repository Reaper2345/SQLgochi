<?php

namespace App\Http\Controllers;

use App\Services\SkillService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use RuntimeException;

class SkillController extends Controller
{
    public function upgrade(Request $request, SkillService $skills, string $skill): RedirectResponse
    {
        try {
            $title = $skills->upgrade($request->user(), $skill);
        } catch (RuntimeException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        return back()->with('success', "Навык «{$title}» улучшен.");
    }
}
