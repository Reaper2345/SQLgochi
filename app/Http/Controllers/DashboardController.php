<?php

namespace App\Http\Controllers;

use App\Models\PetSkin;
use App\Services\AchievementService;
use App\Services\PetCareService;
use App\Services\DailyBonusService;
use App\Services\DailyOrderService;
use App\Services\DailyTaskService;
use App\Services\NotificationService;
use App\Services\PushService;
use App\Services\SkillService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(
        Request $request,
        AchievementService $achievements,
        DailyBonusService $dailyBonus,
        DailyOrderService $dailyOrders,
        NotificationService $notifications,
        PushService $push,
        DailyTaskService $dailyTasks,
        SkillService $skills,
    ): Response {
        $user = $request->user();

        $accents = collect(config('skins', []))
            ->mapWithKeys(fn (array $skin): array => [$skin['name'] => $skin['accent']]);

        $equippedSkins = $user->skins()->wherePivot('is_equipped', true)->get();

        $daily = $dailyBonus->claim($user);
        $unlocked = $achievements->sync($user);

        if ($daily !== null) {
            $user->refresh();
            session()->flash(
                'success',
                "Ежедневный бонус: +{$daily['amount']} ¥ (серия {$daily['streak']} дн.).",
            );
        }

        if ($unlocked !== []) {
            $titles = collect($unlocked)->map(fn (array $row): string => $row['title'])->implode(', ');
            session()->flash('success', trim((session('success') ? session('success').' ' : '')."Достижения: {$titles}."));
        }

        $dailyOrder = $dailyOrders->current();

        if ($dailyOrder !== null) {
            $alreadyNotified = \App\Models\AppNotification::query()
                ->where('user_id', $user->id)
                ->where('type', 'daily_order')
                ->whereDate('created_at', today())
                ->exists();

            if (! $alreadyNotified) {
                $notifications->push(
                    $user->id,
                    'daily_order',
                    'Заказ дня',
                    "«{$dailyOrder->title}» сегодня платит на ".$dailyOrders->bonusPercent().'% больше.',
                );
            }
        }

        $care = app(PetCareService::class);
        $user->pets()->get()->each(fn ($ownedPet) => $care->decay($ownedPet));

        $pet = $user->pet()->first();

        return Inertia::render('Dashboard', [
            'pet' => $pet === null ? null : array_merge($pet->toArray(), [
                'stage' => $pet->stageLabel(),
                'care' => $care->status($pet),
                'next_stage_level' => $pet->nextStageLevel(),
            ]),
            'pets' => $user->pets()
                ->orderByDesc('is_active')
                ->orderBy('id')
                ->get(['id', 'name', 'type', 'hunger', 'happiness', 'level', 'experience', 'is_active', 'is_dead'])
                ->map(fn ($row): array => array_merge($row->toArray(), [
                    'stage' => $row->stageLabel(),
                ])),
            'equippedSkins' => $equippedSkins->map(fn (PetSkin $equipped): array => [
                'id' => $equipped->id,
                'name' => $equipped->name,
                'type' => $equipped->type,
                'layer_type' => $equipped->layer_type,
                'svg_content' => $equipped->svg_content,
                'accent' => $accents[$equipped->name] ?? '#22d3ee',
            ])->values(),
            'dailyTasks' => $dailyTasks->board($user),
            'skills' => $skills->board($user),
            'push' => [
                'enabled' => $push->enabled(),
                'public_key' => $push->publicKey(),
            ],
            'achievements' => $achievements->board($user),
            'dailyOrder' => $dailyOrder === null ? null : [
                'id' => $dailyOrder->id,
                'title' => $dailyOrder->title,
                'reward' => (float) $dailyOrder->reward,
                'bonus_percent' => $dailyOrders->bonusPercent(),
                'bonus' => $dailyOrders->bonusFor($dailyOrder),
                'owner' => $dailyOrder->user?->name,
                'is_mine' => $dailyOrder->user_id === $user->id,
            ],
            'daily' => [
                'streak' => (int) $user->daily_streak,
                'claimed_today' => $user->last_daily_at?->isToday() ?? false,
                'next_amount' => (int) config('economy.daily_bonus_base', 150) * min(
                    (int) $user->daily_streak + 1,
                    (int) config('economy.daily_bonus_cap', 7),
                ),
            ],
        ]);
    }
}
