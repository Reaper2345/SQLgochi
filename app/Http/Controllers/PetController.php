<?php

namespace App\Http\Controllers;

use App\Models\Pet;
use App\Models\PetSkin;
use App\Services\PetService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class PetController extends Controller
{
    public function __construct(private readonly PetService $pets) {}

    /**
     * Every pet the player owns, plus the skin wardrobe.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();

        $pets = $user->pets()
            ->orderByDesc('is_active')
            ->orderBy('id')
            ->get()
            ->map(fn (Pet $pet): array => [
                'id' => $pet->id,
                'name' => $pet->name,
                'type' => $pet->type,
                'hunger' => $pet->hunger,
                'happiness' => $pet->happiness,
                'level' => $pet->level,
                'experience' => $pet->experience,
                'is_active' => $pet->is_active,
                'is_dead' => $pet->is_dead,
            ]);

        $accents = collect(config('skins', []))
            ->mapWithKeys(fn (array $skin): array => [$skin['name'] => $skin['accent']]);

        $skins = $user->skins()
            ->get()
            ->map(fn (PetSkin $skin): array => [
                'id' => $skin->id,
                'name' => $skin->name,
                'type' => $skin->type,
                'rarity' => $skin->rarity,
                'accent' => $accents[$skin->name] ?? '#22d3ee',
                'equipped' => (bool) $skin->pivot->is_equipped,
            ]);

        return Inertia::render('MyPets', [
            'pets' => $pets,
            'skins' => $skins,
            'activePetId' => $user->pet()->value('id'),
        ]);
    }

    /**
     * Feeding is resolved after a client-side skill check, so the client only
     * sends the outcome — never the stats.
     */
    public function feed(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'success_level' => ['required', 'string', 'in:perfect,good,miss'],
        ]);

        return $this->act($request, 'feed', $data['success_level']);
    }

    public function play(Request $request): RedirectResponse
    {
        return $this->act($request, 'play');
    }

    public function wash(Request $request): RedirectResponse
    {
        return $this->act($request, 'wash');
    }

    /**
     * Only one pet can be active at a time.
     */
    public function activate(Request $request, Pet $pet): RedirectResponse
    {
        abort_unless($pet->user_id === $request->user()?->id, 403);

        if ($pet->is_dead) {
            return back()->with('error', 'Этот питомец больше не может быть активным.');
        }

        DB::transaction(function () use ($request, $pet): void {
            $request->user()->pets()->update(['is_active' => false]);
            $pet->forceFill(['is_active' => true])->save();
        });

        return back()->with('success', "Активный питомец: {$pet->name}.");
    }

    /**
     * Toggles a skin the player owns.
     */
    public function equipSkin(Request $request, PetSkin $skin): RedirectResponse
    {
        $user = $request->user();

        $owned = DB::table('user_skins')
            ->where('user_id', $user->id)
            ->where('pet_skin_id', $skin->id)
            ->first();

        if ($owned === null) {
            return back()->with('error', 'Этот скин ещё не получен.');
        }

        $wasEquipped = (bool) $owned->is_equipped;

        DB::transaction(function () use ($user, $skin, $wasEquipped): void {
            DB::table('user_skins')->where('user_id', $user->id)->update(['is_equipped' => false]);

            if (! $wasEquipped) {
                DB::table('user_skins')
                    ->where('user_id', $user->id)
                    ->where('pet_skin_id', $skin->id)
                    ->update(['is_equipped' => true]);
            }
        });

        return back()->with('success', $wasEquipped ? 'Скин снят.' : "Скин «{$skin->name}» надет.");
    }

    private function act(Request $request, string $action, string $level = 'good'): RedirectResponse
    {
        $pet = $request->user()?->pet()->first();

        if (! $pet instanceof Pet) {
            return back()->with('error', 'У вас нет активного питомца.');
        }

        $result = $this->pets->apply($pet, $action, $level);

        return back()->with('success', $result['message']);
    }
}
