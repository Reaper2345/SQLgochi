<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\GamePageController;
use App\Http\Controllers\LeaderboardController;
use Illuminate\Support\Facades\Route;

Route::redirect('/', '/dashboard');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/dashboard', DashboardController::class)->name('dashboard');

    Route::get('/orders', [GamePageController::class, 'orders'])->name('orders.index');
    Route::get('/market', [GamePageController::class, 'market'])->name('market.index');

    Route::get('/leaderboard', LeaderboardController::class)->name('leaderboard.index');

    Route::get('/profile', [GamePageController::class, 'profile'])->name('profile.edit');
});
