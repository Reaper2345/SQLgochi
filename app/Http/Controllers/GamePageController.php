<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use Inertia\Response;

class GamePageController extends Controller
{
    public function orders(): Response
    {
        return Inertia::render('Orders');
    }

    public function market(): Response
    {
        return Inertia::render('Market');
    }

    public function profile(): Response
    {
        return Inertia::render('Profile');
    }
}
