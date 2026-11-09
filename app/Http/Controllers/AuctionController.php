<?php

namespace App\Http\Controllers;

use App\Models\AuctionLot;
use App\Models\Pet;
use App\Models\PetSkin;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

class AuctionController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $accents = $this->skinAccents();

        $lots = AuctionLot::query()
            ->active()
            ->with('seller:id,name')
            ->latest()
            ->paginate(12)
            ->through(fn (AuctionLot $lot): array => $this->present($lot, $user->id, $accents));

        $myLots = AuctionLot::query()
            ->active()
            ->where('seller_id', $user->id)
            ->latest()
            ->get()
            ->map(fn (AuctionLot $lot): array => $this->present($lot, $user->id, $accents));

        return Inertia::render('Auction', [
            'lots' => $lots,
            'myLots' => $myLots,
            'sellable' => $this->sellableItems($user, $accents),
            'balance' => (float) $user->balance,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'item_type' => ['required', 'string', 'in:pet,skin'],
            'item_id' => ['required', 'integer', 'min:1'],
            'price' => ['required', 'numeric', 'min:1', 'max:1000000'],
        ]);

        $user = $request->user();

        if ($data['item_type'] === AuctionLot::ITEM_PET) {
            $pet = $user->pets()->whereKey($data['item_id'])->first();

            if ($pet === null) {
                throw ValidationException::withMessages(['item_id' => 'Это не ваш питомец.']);
            }

            if ($pet->is_active) {
                throw ValidationException::withMessages([
                    'item_id' => 'Нельзя продать активного питомца — сначала переключитесь на другого.',
                ]);
            }
        } else {
            $owned = DB::table('user_skins')
                ->where('user_id', $user->id)
                ->where('pet_skin_id', $data['item_id'])
                ->first();

            if ($owned === null) {
                throw ValidationException::withMessages(['item_id' => 'Этот скин вам не принадлежит.']);
            }

            if ((bool) $owned->is_equipped) {
                throw ValidationException::withMessages(['item_id' => 'Снимите скин перед продажей.']);
            }
        }

        $alreadyListed = AuctionLot::query()
            ->active()
            ->where('item_type', $data['item_type'])
            ->where('item_id', $data['item_id'])
            ->exists();

        if ($alreadyListed) {
            throw ValidationException::withMessages(['item_id' => 'Этот предмет уже выставлен на аукцион.']);
        }

        AuctionLot::create([
            'seller_id' => $user->id,
            'item_type' => $data['item_type'],
            'item_id' => $data['item_id'],
            'price' => $data['price'],
            'status' => 'active',
        ]);

        return back()->with('success', 'Лот выставлен на аукцион.');
    }

    public function buy(Request $request, AuctionLot $lot): RedirectResponse
    {
        $buyer = $request->user();
        $price = (float) $lot->price;

        try {
            DB::transaction(function () use ($lot, $buyer): void {
                $locked = AuctionLot::query()->lockForUpdate()->findOrFail($lot->id);

                if ($locked->status !== 'active') {
                    throw new RuntimeException('Лот уже продан или отменён.');
                }

                if ($locked->seller_id === $buyer->id) {
                    throw new RuntimeException('Нельзя купить собственный лот.');
                }

                $buyerFresh = User::query()->lockForUpdate()->findOrFail($buyer->id);
                $sellerFresh = User::query()->lockForUpdate()->findOrFail($locked->seller_id);

                $amount = (float) $locked->price;

                if ((float) $buyerFresh->balance < $amount) {
                    throw new RuntimeException('Недостаточно ¥ для покупки лота.');
                }

                $buyerFresh->decrement('balance', $amount);
                $sellerFresh->increment('balance', $amount);

                $this->transfer($locked, $sellerFresh->id, $buyerFresh->id);

                $locked->forceFill([
                    'status' => 'sold',
                    'buyer_id' => $buyerFresh->id,
                ])->save();
            });
        } catch (RuntimeException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        return back()->with('success', 'Лот куплен за '.number_format($price, 2, '.', '').' ¥.');
    }

    public function cancel(Request $request, AuctionLot $lot): RedirectResponse
    {
        abort_unless($lot->seller_id === $request->user()?->id, 403);

        if ($lot->status !== 'active') {
            return back()->with('error', 'Этот лот уже нельзя отменить.');
        }

        $lot->forceFill(['status' => 'cancelled'])->save();

        return back()->with('success', 'Лот снят с продажи.');
    }

    /**
     * Moves the item to the buyer.
     */
    private function transfer(AuctionLot $lot, int $sellerId, int $buyerId): void
    {
        if ($lot->item_type === AuctionLot::ITEM_PET) {
            Pet::query()
                ->whereKey($lot->item_id)
                ->where('user_id', $sellerId)
                ->update([
                    'user_id' => $buyerId,
                    'is_active' => false,
                ]);

            return;
        }

        DB::table('user_skins')
            ->where('user_id', $sellerId)
            ->where('pet_skin_id', $lot->item_id)
            ->update(['is_equipped' => false]);

        DB::table('user_skins')
            ->where('user_id', $sellerId)
            ->where('pet_skin_id', $lot->item_id)
            ->delete();

        DB::table('user_skins')->insertOrIgnore([
            'user_id' => $buyerId,
            'pet_skin_id' => $lot->item_id,
            'is_equipped' => false,
        ]);
    }

    /**
     * @param  Collection<string, string>  $accents
     * @return array<string, mixed>
     */
    private function present(AuctionLot $lot, int $userId, Collection $accents): array
    {
        $isPet = $lot->item_type === AuctionLot::ITEM_PET;

        $pet = $isPet ? Pet::query()->find($lot->item_id) : null;
        $skin = $isPet ? null : PetSkin::query()->find($lot->item_id);

        return [
            'id' => $lot->id,
            'item_type' => $lot->item_type,
            'price' => (float) $lot->price,
            'seller_id' => $lot->seller_id,
            'seller_name' => $lot->seller?->name ?? 'Unknown architect',
            'is_mine' => $lot->seller_id === $userId,
            'name' => $pet?->name ?? $skin?->name ?? 'Removed item',
            'subtitle' => $isPet
                ? (($pet?->type ?? 'pet').' · Lv. '.($pet?->level ?? 1))
                : (($skin?->type ?? 'skin').' · '.($skin?->rarity ?? 'common')),
            'accent' => $skin ? ($accents[$skin->name] ?? '#22d3ee') : null,
            'created_at' => $lot->created_at?->toIso8601String(),
        ];
    }

    /**
     * Items the current user may put on the block.
     *
     * @param  Collection<string, string>  $accents
     * @return array<int, array<string, mixed>>
     */
    private function sellableItems(User $user, Collection $accents): array
    {
        $listedPets = AuctionLot::query()->active()->where('item_type', 'pet')->pluck('item_id')->all();
        $listedSkins = AuctionLot::query()->active()->where('item_type', 'skin')->pluck('item_id')->all();

        $pets = $user->pets()
            ->where('is_active', false)
            ->where('is_dead', false)
            ->whereNotIn('id', $listedPets)
            ->get()
            ->map(fn (Pet $pet): array => [
                'value' => 'pet:'.$pet->id,
                'label' => "{$pet->name} (питомец · Lv. {$pet->level})",
            ]);

        $skins = $user->skins()
            ->wherePivot('is_equipped', false)
            ->get()
            ->filter(fn (PetSkin $skin): bool => ! in_array($skin->id, $listedSkins, true))
            ->map(fn (PetSkin $skin): array => [
                'value' => 'skin:'.$skin->id,
                'label' => "{$skin->name} ({$skin->type} · {$skin->rarity})",
                'accent' => $accents[$skin->name] ?? '#22d3ee',
            ]);

        return $pets->concat($skins)->values()->all();
    }

    /**
     * @return Collection<string, string>
     */
    private function skinAccents(): Collection
    {
        return collect(config('skins', []))
            ->mapWithKeys(fn (array $skin): array => [$skin['name'] => $skin['accent']]);
    }
}
