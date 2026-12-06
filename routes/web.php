<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\BannedController;
use App\Http\Controllers\Admin\AdminExportController;
use App\Http\Controllers\Admin\AdminLogController;
use App\Http\Controllers\Admin\CatalogController;
use App\Http\Controllers\Admin\ModerationController;
use App\Http\Controllers\Admin\OrderAdminController;
use App\Http\Controllers\AuctionController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\Dev\RarityPreviewController;
use App\Http\Controllers\EmailVerificationController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\LeaderboardController;
use App\Http\Controllers\MacroController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PushSubscriptionController;
use App\Http\Controllers\SkillController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\RulesController;
use App\Http\Controllers\PetController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ShopController;
use App\Http\Controllers\SkinWheelController;
use App\Http\Controllers\WheelController;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class)->name('health');

Route::redirect('/', '/dashboard');

Route::get('/banned', BannedController::class)->name('banned');

// Local-only visual harness (404 elsewhere).
Route::get('/dev/rarity-preview', RarityPreviewController::class)->name('dev.rarity-preview');

// Code-based email verification (works for signed-in but unverified users).
Route::middleware('auth')->group(function () {
    Route::post('/email/verify-code', [EmailVerificationController::class, 'verify'])->middleware('throttle:10,1')->name('verification.code');
    Route::post('/email/resend-code', [EmailVerificationController::class, 'resend'])->middleware('throttle:5,1')->name('verification.resend');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/dashboard', DashboardController::class)->name('dashboard');

    Route::get('/rules', RulesController::class)->name('rules');

    Route::get('/orders', [OrderController::class, 'index'])->name('orders.index');
    Route::get('/orders/{order}/build', [OrderController::class, 'build'])->name('orders.build');
    Route::post('/orders/{order}/save', [OrderController::class, 'save'])->middleware('throttle:20,1')->name('orders.save');
    Route::post('/orders/{order}/validate', [OrderController::class, 'validateSchema'])->middleware('throttle:20,1')->name('orders.validate');

    Route::get('/orders/{order}/terminal', [OrderController::class, 'terminal'])->name('orders.terminal');
    Route::post('/orders/{order}/query', [OrderController::class, 'query'])->middleware('throttle:60,1')->name('orders.query');
    Route::post('/orders/{order}/abandon', [OrderController::class, 'abandon'])->middleware('throttle:10,1')->name('orders.abandon');
    Route::post('/orders/{order}/complete', [OrderController::class, 'complete'])->middleware('throttle:10,1')->name('orders.complete');

    Route::get('/pet/skill-challenge', [PetController::class, 'skillChallenge'])->middleware('throttle:30,1')->name('pet.skill-challenge');
    Route::post('/pet/feed', [PetController::class, 'feed'])->middleware('throttle:60,1')->name('pet.feed');
    Route::post('/pet/play', [PetController::class, 'play'])->middleware('throttle:60,1')->name('pet.play');
    Route::post('/pet/wash', [PetController::class, 'wash'])->middleware('throttle:60,1')->name('pet.wash');
    Route::post('/pet/equip-skin/{skin}', [PetController::class, 'equipSkin'])->name('pet.equip-skin');

    Route::get('/pets', [PetController::class, 'index'])->name('pets.index');
    Route::post('/pets/{pet}/activate', [PetController::class, 'activate'])->name('pets.activate');

    Route::get('/shop', [ShopController::class, 'index'])->name('shop.index');
    Route::post('/shop/buy', [ShopController::class, 'buy'])->middleware('throttle:30,1')->name('shop.buy');
    Route::post('/shop/pet/{species}', [ShopController::class, 'purchaseSpecies'])->middleware('throttle:10,1')->name('shop.pet');
    Route::post('/inventory/{inventory}/use', [ShopController::class, 'useItem'])->middleware('throttle:30,1')->name('inventory.use');

    Route::get('/wheel', [WheelController::class, 'index'])->name('wheel.index');
    Route::post('/wheel/spin', [WheelController::class, 'spin'])->middleware('throttle:30,1')->name('wheel.spin');

    Route::get('/wheel/skins', [SkinWheelController::class, 'index'])->name('wheel.skins');
    Route::post('/wheel/skins/spin', [SkinWheelController::class, 'spin'])->middleware('throttle:30,1')->name('wheel.skins.spin');

    Route::get('/auction/history', [AuctionController::class, 'history'])->name('auction.history');
    Route::get('/auction', [AuctionController::class, 'index'])->name('auction.index');
    Route::post('/auction', [AuctionController::class, 'store'])->middleware('throttle:20,1')->name('auction.store');
    Route::post('/auction/{lot}/bid', [AuctionController::class, 'bid'])->middleware('throttle:60,1')->name('auction.bid');
    Route::delete('/auction/{lot}', [AuctionController::class, 'cancel'])->name('auction.cancel');

    Route::get('/macros', [MacroController::class, 'index'])->name('macros.index');
    Route::post('/macros', [MacroController::class, 'store'])->middleware('throttle:10,1')->name('macros.store');
    Route::post('/macros/{macro}/run', [MacroController::class, 'run'])->middleware('throttle:30,1')->name('macros.run');
    Route::delete('/macros/{macro}', [MacroController::class, 'destroy'])->name('macros.destroy');

    Route::post('/skills/{skill}/upgrade', [SkillController::class, 'upgrade'])->middleware('throttle:20,1')->name('skills.upgrade');

    Route::post('/push/subscribe', [PushSubscriptionController::class, 'store'])->middleware('throttle:20,1')->name('push.subscribe');
    Route::post('/push/unsubscribe', [PushSubscriptionController::class, 'destroy'])->name('push.unsubscribe');

    Route::get('/notifications/all', [NotificationController::class, 'page'])->name('notifications.page');
    Route::get('/notifications', [NotificationController::class, 'index'])->name('notifications.index');
    Route::post('/notifications/read-all', [NotificationController::class, 'markAll'])->name('notifications.readAll');
    Route::post('/notifications/{notification}/read', [NotificationController::class, 'markRead'])->name('notifications.read');

    Route::redirect('/market', '/shop');

    Route::get('/leaderboard', LeaderboardController::class)->name('leaderboard.index');

    Route::post('/profile/avatar', [ProfileController::class, 'updateAvatar'])->middleware('throttle:10,1')->name('profile.avatar');
    Route::patch('/profile/bio', [ProfileController::class, 'updateBio'])->name('profile.bio');
    Route::get('/profile', [ProfileController::class, 'own'])->name('profile.edit');
    Route::get('/profile/{user}', [ProfileController::class, 'show'])->name('profile.show');

    Route::middleware('admin')->prefix('admin')->name('admin.')->group(function () {
        Route::get('/', [AdminController::class, 'index'])->name('index');
        Route::post('/users/{user}/money', [AdminController::class, 'giveMoney'])->name('money');
        Route::post('/users/{user}/pet', [AdminController::class, 'givePet'])->name('pet');
    Route::post('/users/{user}/skin', [AdminController::class, 'giveSkin'])->name('skin');
        Route::post('/users/{user}/ban', [AdminController::class, 'toggleBan'])->name('ban');

        Route::get('/catalog', [CatalogController::class, 'index'])->name('catalog.index');

        Route::get('/moderation', [ModerationController::class, 'index'])->name('moderation.index');
    Route::get('/logs', [AdminLogController::class, 'index'])->name('logs.index');
    Route::get('/export/orders', [AdminExportController::class, 'orders'])->name('export.orders');
    Route::get('/export/users', [AdminExportController::class, 'users'])->name('export.users');

    Route::get('/orders', [OrderAdminController::class, 'index'])->name('orders.index');
        Route::post('/orders', [OrderAdminController::class, 'store'])->name('orders.store');
        Route::put('/orders/{order}', [OrderAdminController::class, 'update'])->name('orders.update');
        Route::delete('/orders/{order}', [OrderAdminController::class, 'destroy'])->name('orders.destroy');

        Route::post('/catalog/species', [CatalogController::class, 'storeSpecies'])->name('catalog.species.store');
        Route::patch('/catalog/species/{species}', [CatalogController::class, 'updateSpecies'])->name('catalog.species.update');
        Route::delete('/catalog/species/{species}', [CatalogController::class, 'destroySpecies'])->name('catalog.species.destroy');

        Route::post('/catalog/skins', [CatalogController::class, 'storeSkin'])->name('catalog.skins.store');
        Route::patch('/catalog/skins/{skin}', [CatalogController::class, 'updateSkin'])->name('catalog.skins.update');
        Route::delete('/catalog/skins/{skin}', [CatalogController::class, 'destroySkin'])->name('catalog.skins.destroy');

        Route::post('/catalog/prizes', [CatalogController::class, 'storePrize'])->name('catalog.prizes.store');
        Route::patch('/catalog/prizes/{prize}', [CatalogController::class, 'updatePrize'])->name('catalog.prizes.update');
        Route::delete('/catalog/prizes/{prize}', [CatalogController::class, 'destroyPrize'])->name('catalog.prizes.destroy');
    });
});
