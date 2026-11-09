<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminController extends Controller
{
    private const PET_TYPES = ['kitten', 'cat', 'matted_cat', 'hamster', 'dog'];

    private const PET_LABELS = [
        'kitten' => 'Kitten',
        'cat' => 'Cat',
        'matted_cat' => 'Matted Cat',
        'hamster' => 'Hamster',
        'dog' => 'Dog',
    ];

    public function index(): Response
    {
        $users = User::query()
            ->with('pet:id,user_id,name,type')
            ->orderBy('id')
            ->paginate(20)
            ->through(fn (User $user): array => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'balance' => (float) $user->balance,
                'is_banned' => $user->is_banned,
                'avatar_url' => $user->avatar_url,
                'active_pet' => $user->pet?->name,
                'active_pet_type' => $user->pet?->type,
                'pets_count' => $user->pets()->count(),
            ]);

        return Inertia::render('Admin/Dashboard', [
            'users' => $users,
            'petTypes' => collect(self::PET_LABELS)
                ->map(fn (string $label, string $value): array => ['value' => $value, 'label' => $label])
                ->values(),
        ]);
    }

    public function giveMoney(Request $request, User $user): RedirectResponse
    {
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'min:-100000', 'max:100000', 'not_in:0'],
        ], [
            'amount.not_in' => 'Сумма не может быть нулевой.',
        ]);

        $amount = (float) $data['amount'];

        if ($amount < 0 && (float) $user->balance < abs($amount)) {
            return back()->with('error', 'У пользователя недостаточно средств для списания.');
        }

        $user->increment('balance', $amount);

        return back()->with(
            'success',
            ($amount > 0 ? 'Начислено ' : 'Списано ')
            .number_format(abs($amount), 2, '.', '').' ¥ для '.$user->name.'.',
        );
    }

    public function givePet(Request $request, User $user): RedirectResponse
    {
        $data = $request->validate([
            'type' => ['required', 'string', 'in:'.implode(',', self::PET_TYPES)],
            'name' => ['nullable', 'string', 'max:60'],
        ]);

        $hasActivePet = $user->pet()->exists();
        $count = $user->pets()->count();
        $name = $data['name'] ?? null;

        $pet = $user->pets()->create([
            'type' => $data['type'],
            'name' => ($name !== null && $name !== '') ? $name : (self::PET_LABELS[$data['type']].' '.($count + 1)),
            'hunger' => 60,
            'happiness' => 60,
            'level' => 1,
            'experience' => 0,
            'is_active' => ! $hasActivePet,
            'is_dead' => false,
        ]);

        return back()->with('success', "Питомец {$pet->name} выдан пользователю {$user->name}.");
    }

    public function toggleBan(Request $request, User $user): RedirectResponse
    {
        if ($user->id === $request->user()?->id) {
            return back()->with('error', 'Нельзя забанить самого себя.');
        }

        if ($user->role === 'admin') {
            return back()->with('error', 'Администратора нельзя забанить.');
        }

        $user->forceFill(['is_banned' => ! $user->is_banned])->save();

        return back()->with('success', $user->is_banned
            ? "{$user->name} забанен."
            : "{$user->name} разбанен.");
    }
}
