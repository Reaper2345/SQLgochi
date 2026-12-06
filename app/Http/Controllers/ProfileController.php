<?php

namespace App\Http\Controllers;

use App\Models\PetSkin;
use App\Models\AuctionLot;
use App\Models\Pet;
use App\Models\PetSkin as SkinModel;
use App\Models\User;
use App\Models\WheelSpin;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * The signed-in architect's own dossier (editable).
     */
    public function own(Request $request): Response
    {
        return $this->render($request, $request->user());
    }

    /**
     * Any architect's public dossier.
     */
    public function show(Request $request, User $user): Response
    {
        return $this->render($request, $user);
    }

    public function updateAvatar(Request $request): RedirectResponse
    {
        $request->validate([
            'avatar' => ['required', 'image', 'mimes:jpeg,jpg,png', 'max:2048', 'dimensions:max_width=2000,max_height=2000'],
        ], [
            'avatar.image' => 'Файл должен быть изображением.',
            'avatar.mimes' => 'Только JPEG или PNG.',
            'avatar.max' => 'Максимальный размер — 2 МБ.',
        ]);

        $user = $request->user();
        $previous = $user->avatar_path;

        $path = $request->file('avatar')->store('avatars', 'public');

        $user->forceFill(['avatar_path' => $path])->save();

        if (is_string($previous) && str_starts_with($previous, 'avatars/') && $previous !== $path) {
            Storage::disk('public')->delete($previous);
        }

        return back()->with('success', 'Аватар обновлён.');
    }

    public function updateBio(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'bio' => ['nullable', 'string', 'max:500'],
        ]);

        $request->user()->forceFill(['bio' => $data['bio'] ?? null])->save();

        return back()->with('success', 'Профиль обновлён.');
    }

    private function render(Request $request, User $profile): Response
    {
        $viewer = $request->user();
        $isOwner = $viewer !== null && $viewer->id === $profile->id;

        $pet = $profile->pet()->first();

        $accents = collect(config('skins', []))
            ->mapWithKeys(fn (array $skin): array => [$skin['name'] => $skin['accent']]);

        $equippedSkins = $profile->skins()->wherePivot('is_equipped', true)->get();

        $completed = $profile->orders()->where('status', 'completed');

        $activity = collect()
            ->merge(
                $profile->orders()
                    ->where('status', 'completed')
                    ->latest('updated_at')
                    ->take(6)
                    ->get()
                    ->map(fn ($order): array => [
                        'type' => 'order',
                        'title' => 'Заказ сдан: '.$order->title,
                        'description' => 'Награда за контракт',
                        'amount' => (float) $order->reward,
                        'at' => $order->updated_at?->toIso8601String(),
                    ]),
            )
            ->merge(
                $profile->achievements()
                    ->orderByDesc('user_achievements.unlocked_at')
                    ->take(5)
                    ->get()
                    ->map(fn ($achievement): array => [
                        'type' => 'achievement',
                        'title' => 'Достижение: '.$achievement->title,
                        'description' => (string) $achievement->description,
                        'amount' => (float) $achievement->reward,
                        'at' => $achievement->pivot?->unlocked_at ? \Carbon\Carbon::parse($achievement->pivot->unlocked_at)->toIso8601String() : null,
                    ]),
            )
            ->merge(
                WheelSpin::query()
                    ->where('user_id', $profile->id)
                    ->latest()
                    ->take(5)
                    ->get()
                    ->map(fn (WheelSpin $spin): array => [
                        'type' => 'wheel',
                        'title' => 'Колесо: '.$spin->prize_label,
                        'description' => 'Прокрутка колеса фортуны',
                        'amount' => null,
                        'at' => $spin->created_at?->toIso8601String(),
                    ]),
            )
            ->merge(
                AuctionLot::query()
                    ->where('status', 'sold')
                    ->where(fn ($query) => $query->where('seller_id', $profile->id)->orWhere('buyer_id', $profile->id))
                    ->latest('updated_at')
                    ->take(5)
                    ->get()
                    ->map(function (AuctionLot $lot) use ($profile): array {
                        $name = $lot->item_type === AuctionLot::ITEM_PET
                            ? (Pet::find($lot->item_id)?->name ?? 'Питомец')
                            : (SkinModel::find($lot->item_id)?->name ?? 'Скин');

                        return [
                            'type' => 'auction',
                            'title' => ($lot->seller_id === $profile->id ? 'Лот продан: ' : 'Лот куплен: ').$name,
                            'description' => $lot->seller_id === $profile->id ? 'Продажа на аукционе' : 'Покупка на аукционе',
                            'amount' => (float) $lot->price,
                            'at' => $lot->updated_at?->toIso8601String(),
                        ];
                    }),
            )
            ->filter(fn (array $row): bool => $row['at'] !== null)
            ->sortByDesc('at')
            ->take(15)
            ->values()
            ->all();

        return Inertia::render('Profile', [
            'profile' => [
                'id' => $profile->id,
                'name' => $profile->name,
                'email' => $isOwner ? $profile->email : null,
                'role' => $profile->role,
                'avatar_url' => $profile->avatar_url,
                'bio' => $profile->bio,
                'balance' => (float) $profile->balance,
                'joined_at' => $profile->created_at?->toIso8601String(),
                'is_banned' => $profile->is_banned,
            ],
            'pet' => $pet === null ? null : [
                'id' => $pet->id,
                'name' => $pet->name,
                'type' => $pet->type,
                'level' => $pet->level,
                'experience' => $pet->experience,
                'hunger' => $pet->hunger,
                'happiness' => $pet->happiness,
            ],
            'skins' => $equippedSkins->map(fn (PetSkin $equipped): array => [
                'id' => $equipped->id,
                'name' => $equipped->name,
                'type' => $equipped->type,
                'layer_type' => $equipped->layer_type,
                'svg_content' => $equipped->svg_content,
                'accent' => $accents[$equipped->name] ?? '#22d3ee',
            ])->values(),
            'stats' => [
                'completed_orders' => (clone $completed)->count(),
                'total_earned' => (float) (clone $completed)->sum('reward'),
                'pets' => $profile->pets()->count(),
                'skins' => $profile->skins()->count(),
            ],
            'activity' => $activity,
            'isOwner' => $isOwner,
        ]);
    }
}
