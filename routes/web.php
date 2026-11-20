<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AuctionController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\LeaderboardController;
use App\Http\Controllers\MacroController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\PetController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ShopController;
use App\Http\Controllers\WheelController;
use Illuminate\Support\Facades\Route;

Route::redirect('/', '/dashboard');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/dashboard', DashboardController::class)->name('dashboard');

    Route::get('/orders', [OrderController::class, 'index'])->name('orders.index');
    Route::get('/orders/{order}/build', [OrderController::class, 'build'])->name('orders.build');
    Route::post('/orders/{order}/save', [OrderController::class, 'save'])->name('orders.save');
    Route::post('/orders/{order}/validate', [OrderController::class, 'validateSchema'])->name('orders.validate');
    Route::get('/orders/{order}/terminal', [OrderController::class, 'terminal'])->name('orders.terminal');
    Route::post('/orders/{order}/query', [OrderController::class, 'query'])->name('orders.query');
    Route::post('/orders/{order}/complete', [OrderController::class, 'complete'])->name('orders.complete');

    Route::post('/pet/feed', [PetController::class, 'feed'])->name('pet.feed');
    Route::post('/pet/play', [PetController::class, 'play'])->name('pet.play');
    Route::post('/pet/wash', [PetController::class, 'wash'])->name('pet.wash');
    Route::post('/pet/equip-skin/{skin}', [PetController::class, 'equipSkin'])->name('pet.equip-skin');

    Route::get('/pets', [PetController::class, 'index'])->name('pets.index');
    Route::post('/pets/{pet}/activate', [PetController::class, 'activate'])->name('pets.activate');

    Route::get('/shop', [ShopController::class, 'index'])->name('shop.index');
    Route::post('/shop/buy', [ShopController::class, 'buy'])->name('shop.buy');
    Route::post('/inventory/{inventory}/use', [ShopController::class, 'useItem'])->name('inventory.use');

    Route::get('/wheel', [WheelController::class, 'index'])->name('wheel.index');
    Route::post('/wheel/spin', [WheelController::class, 'spin'])->name('wheel.spin');

    Route::get('/auction', [AuctionController::class, 'index'])->name('auction.index');
    Route::post('/auction', [AuctionController::class, 'store'])->name('auction.store');
    Route::post('/auction/{lot}/buy', [AuctionController::class, 'buy'])->name('auction.buy');
    Route::delete('/auction/{lot}', [AuctionController::class, 'cancel'])->name('auction.cancel');

    Route::get('/macros', [MacroController::class, 'index'])->name('macros.index');
    Route::post('/macros', [MacroController::class, 'store'])->name('macros.store');
    Route::post('/macros/{macro}/run', [MacroController::class, 'run'])->name('macros.run');
    Route::delete('/macros/{macro}', [MacroController::class, 'destroy'])->name('macros.destroy');

    Route::redirect('/market', '/shop');

    Route::get('/leaderboard', LeaderboardController::class)->name('leaderboard.index');

    Route::post('/profile/avatar', [ProfileController::class, 'updateAvatar'])->name('profile.avatar');
    Route::patch('/profile/bio', [ProfileController::class, 'updateBio'])->name('profile.bio');
    Route::get('/profile', [ProfileController::class, 'own'])->name('profile.edit');
    Route::get('/profile/{user}', [ProfileController::class, 'show'])->name('profile.show');

    Route::middleware('admin')->prefix('admin')->name('admin.')->group(function () {
        Route::get('/', [AdminController::class, 'index'])->name('index');
        Route::post('/users/{user}/money', [AdminController::class, 'giveMoney'])->name('money');
        Route::post('/users/{user}/pet', [AdminController::class, 'givePet'])->name('pet');
        Route::post('/users/{user}/ban', [AdminController::class, 'toggleBan'])->name('ban');
    });
});
