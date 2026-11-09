<?php

namespace App\Http\Controllers;

use App\Models\PetSkin;
use App\Models\User;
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
            'avatar' => ['required', 'image', 'mimes:jpeg,jpg,png', 'max:2048'],
        ], [
            'avatar.image' => 'Файл должен быть изображением.',
            'avatar.mimes' => 'Только JPEG или PNG.',
            'avatar.max' => 'Максимальный размер — 2 МБ.',
        ]);

        $user = $request->user();
        $previous = $user->avatar_path;

        $path = $request->file('avatar')->store('avatars', 'public');

        $user->forceFill(['avatar_path' => $path])->save();

        if (is_string($previous) && $previous !== '' && $previous !== $path) {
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

        $skin = $profile->skins()->wherePivot('is_equipped', true)->first();

        $completed = $profile->orders()->where('status', 'completed');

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
            'skin' => $skin instanceof PetSkin ? [
                'id' => $skin->id,
                'name' => $skin->name,
                'type' => $skin->type,
                'accent' => $accents[$skin->name] ?? '#22d3ee',
            ] : null,
            'stats' => [
                'completed_orders' => (clone $completed)->count(),
                'total_earned' => (float) (clone $completed)->sum('reward'),
                'pets' => $profile->pets()->count(),
                'skins' => $profile->skins()->count(),
            ],
            'isOwner' => $isOwner,
        ]);
    }
}
