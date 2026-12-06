<?php

namespace App\Http\Controllers;

use App\Models\AdminLog;
use App\Models\PetSkin;
use App\Models\User;
use App\Services\AdminLogService;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminController extends Controller
{
    private const PET_TYPES = ['kitten', 'cat', 'matted_cat', 'hamster', 'dog', 'adm_ham_egp'];

    private const PET_LABELS = [
        'kitten' => 'Kitten',
        'cat' => 'Cat',
        'matted_cat' => 'Matted Cat',
        'hamster' => 'Hamster',
        'dog' => 'Dog',
        'adm_ham_egp' => 'AA24',
    ];

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('q', ''));

        $sort = in_array($request->query('sort'), ['id', 'name', 'balance', 'role', 'created_at'], true)
            ? (string) $request->query('sort')
            : 'id';
        $dir = $request->query('dir') === 'desc' ? 'desc' : 'asc';

        $users = User::query()
            ->when($search !== '', fn ($query) => $query->where(
                fn ($inner) => $inner
                    ->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%"),
            ))
            ->with('pet:id,user_id,name,type')
            ->withCount([
                'pets',
                'orders as completed_orders_count' => fn ($query) => $query->where('status', 'completed'),
            ])
            ->orderBy($sort, $dir)
            ->paginate(20)
            ->withQueryString();

        $banLogs = AdminLog::query()
            ->where('target_type', 'user')
            ->where('action', 'user.ban')
            ->whereIn('target_id', $users->pluck('id'))
            ->with('admin:id,name')
            ->latest('id')
            ->get()
            ->groupBy('target_id');

        $users->through(fn (User $user): array => [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'balance' => (float) $user->balance,
            'is_banned' => (bool) $user->is_banned,
            'ban_reason' => $user->ban_reason,
            'avatar_url' => $user->avatar_url,
            'active_pet' => $user->pet?->name,
            'active_pet_type' => $user->pet?->type,
            'pets_count' => $user->pets_count,
            'completed_orders_count' => $user->completed_orders_count,
            'registered_at' => $user->created_at?->toIso8601String(),
            'ban_logs' => $banLogs->get($user->id, collect())
                ->take(5)
                ->map(fn (AdminLog $log): array => [
                    'description' => $log->description,
                    'admin' => $log->admin?->name ?? 'система',
                    'created_at' => $log->created_at?->toIso8601String(),
                ])
                ->values()
                ->all(),
        ]);

        return Inertia::render('Admin/Dashboard', [
            'users' => $users,
            'filters' => ['q' => $search],
            'sorts' => ['sort' => $sort, 'dir' => $dir],
            'skins' => PetSkin::query()
                ->orderBy('rarity')
                ->orderBy('name')
                ->get(['id', 'name', 'rarity', 'type'])
                ->map(fn (PetSkin $skin): array => [
                    'id' => $skin->id,
                    'name' => $skin->name,
                    'rarity' => $skin->rarity,
                    'type' => $skin->type,
                ])
                ->values(),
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

        $result = DB::transaction(function () use ($user, $amount): bool {
            $locked = User::query()->lockForUpdate()->findOrFail($user->id);

            if ($amount < 0 && (float) $locked->balance < abs($amount)) {
                return false;
            }

            $locked->increment('balance', $amount);

            return true;
        });

        if (! $result) {
            return back()->with('error', 'У пользователя недостаточно средств для списания.');
        }

        app(AdminLogService::class)->record(
            $request->user(),
            'user.money',
            ($amount > 0 ? 'Начислено ' : 'Списано ').number_format(abs($amount), 2, '.', '').' ¥ пользователю '.$user->name.'.',
            'user',
            $user->id,
            ['amount' => $amount],
        );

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

        $adminSpecies = \App\Models\PetSpecies::query()
            ->where('sprite_type', $data['type'])
            ->where('is_admin_only', true)
            ->first();

        $pet = $user->pets()->create([
            'species_id' => $adminSpecies?->id,
            'type' => $data['type'],
            'name' => ($name !== null && $name !== '') ? $name : (self::PET_LABELS[$data['type']].' '.($count + 1)),
            'hunger' => 60,
            'happiness' => 60,
            'level' => 1,
            'experience' => 0,
            'is_active' => ! $hasActivePet,
            'is_dead' => false,
        ]);

        app(AdminLogService::class)->record(
            $request->user(),
            'user.pet',
            "Питомец {$pet->name} выдан пользователю {$user->name}.",
            'pet',
            $pet->id,
        );

        return back()->with('success', "Питомец {$pet->name} выдан пользователю {$user->name}.");
    }

    public function giveSkin(Request $request, User $user): RedirectResponse
    {
        $data = $request->validate([
            'skin_id' => ['required', 'integer', 'exists:pet_skins,id'],
        ]);

        $skin = PetSkin::query()->findOrFail($data['skin_id']);

        if ($user->skins()->whereKey($skin->id)->exists()) {
            return back()->with('error', "У пользователя {$user->name} уже есть скин «{$skin->name}».");
        }

        $user->skins()->syncWithoutDetaching([$skin->id => ['is_equipped' => false]]);

        app(AdminLogService::class)->record(
            $request->user(),
            'user.skin',
            "Скин «{$skin->name}» выдан пользователю {$user->name}.",
            'skin',
            $skin->id,
        );

        return back()->with('success', "Скин «{$skin->name}» выдан {$user->name}.");
    }

    public function toggleBan(Request $request, User $user): RedirectResponse
    {
        if ($user->id === $request->user()?->id) {
            return back()->with('error', 'Нельзя забанить самого себя.');
        }

        if ($user->role === 'admin') {
            return back()->with('error', 'Администратора нельзя забанить.');
        }

        $data = $request->validate([
            'reason' => ['nullable', 'string', 'max:255'],
        ]);
        $reason = trim((string) ($data['reason'] ?? ''));

        if (! $user->is_banned) {
            if ($reason === '') {
                return back()->with('error', 'Укажите причину блокировки — пользователь увидит её на экране бана.');
            }

            $user->forceFill(['is_banned' => true, 'ban_reason' => $reason])->save();
        } else {
            $user->forceFill(['is_banned' => false, 'ban_reason' => null])->save();
        }

        app(AdminLogService::class)->record(
            $request->user(),
            'user.ban',
            ($user->is_banned ? 'Забанен ' : 'Разбанен ').$user->name.'.'
                .($user->is_banned && $reason !== '' ? ' Причина: '.$reason : ''),
            'user',
            $user->id,
        );

        return back()->with('success', $user->is_banned
            ? "{$user->name} забанен."
            : "{$user->name} разбанен.");
    }
}
