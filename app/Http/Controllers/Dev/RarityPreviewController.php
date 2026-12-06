<?php

namespace App\Http\Controllers\Dev;

use App\Http\Controllers\Controller;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Local-only visual harness for the rarity-aware PetAvatar.
 * Returns 404 outside `local`, so it never appears in production.
 */
class RarityPreviewController extends Controller
{
    public function __invoke(): Response
    {
        abort_unless(app()->environment('local'), 404);

        return Inertia::render('Dev/RarityPreview');
    }
}
