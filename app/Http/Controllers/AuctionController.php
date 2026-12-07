<?php

namespace App\Http\Controllers;

use App\Models\AuctionBid;
use App\Models\AuctionLot;
use App\Models\Order;
use App\Models\Pet;
use App\Models\PetSkin;
use App\Models\User;
use App\Services\DeviceService;
use App\Services\NotificationService;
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

        $this->finalizeExpiredLots();

        $lots = AuctionLot::query()
            ->active()
            ->with(['seller:id,name', 'buyer:id,name'])
            ->orderByRaw('COALESCE(ends_at, created_at) asc')
            ->paginate(12)
            ->through(fn (AuctionLot $lot): array => $this->present($lot, $user->id, $accents));

        $myLots = AuctionLot::query()
            ->active()
            ->where('seller_id', $user->id)
            ->with(['buyer:id,name'])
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

    public function history(Request $request): Response
    {
        $user = $request->user();

        $trades = AuctionLot::query()
            ->where('status', 'sold')
            ->where(fn ($query) => $query->where('seller_id', $user->id)->orWhere('buyer_id', $user->id))
            ->with(['seller:id,name', 'buyer:id,name'])
            ->latest('updated_at')
            ->limit(50)
            ->get()
            ->map(fn (AuctionLot $lot): array => [
                'id' => $lot->id,
                'name' => $this->itemName($lot),
                'item_type' => $lot->item_type,
                'rarity' => $this->itemRarity($lot->item_type, (int) $lot->item_id),
                'price' => (float) $lot->price,
                'role' => $lot->seller_id === $user->id ? 'sold' : 'bought',
                'counterparty' => $lot->seller_id === $user->id
                    ? ($lot->buyer?->name ?? 'Архитектор')
                    : ($lot->seller?->name ?? 'Архитектор'),
                'occurred_at' => $lot->updated_at?->toIso8601String(),
            ]);

        $bids = AuctionBid::query()
            ->where('user_id', $user->id)
            ->with('lot')
            ->latest('id')
            ->limit(50)
            ->get()
            ->filter(fn (AuctionBid $bid): bool => $bid->lot !== null)
            ->map(fn (AuctionBid $bid): array => [
                'id' => $bid->id,
                'amount' => (float) $bid->amount,
                'name' => $this->itemName($bid->lot),
                'lot_status' => $bid->lot->status,
                'created_at' => $bid->created_at?->toIso8601String(),
            ]);

        return Inertia::render('AuctionHistory', [
            'trades' => $trades,
            'bids' => $bids,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'item_type' => ['required', 'string', 'in:pet,skin'],
            'item_id' => ['required', 'integer', 'min:1'],
            'price' => ['required', 'numeric', 'decimal:0,2', 'min:100', 'max:1000000'],
        ], [
            'price.min' => 'Стартовая цена не меньше 100 ¥.',
        ]);

        $user = $request->user();

        $this->ensureMayTrade($user);

        $rarity = $this->itemRarity($data['item_type'], (int) $data['item_id']);
        $floorKey = $data['item_type'] === AuctionLot::ITEM_SKIN ? 'min_start_skin' : 'min_start';
        $minStart = (int) config("economy.auction.{$floorKey}.{$rarity}", 500);

        if ((float) $data['price'] < $minStart) {
            throw ValidationException::withMessages([
                'price' => "Стартовая цена для редкости «{$this->rarityLabel($rarity)}» — не меньше {$minStart} ¥.",
            ]);
        }

        $maxPrice = $this->maxPrice($data['item_type'], (int) $data['item_id']);

        if ((float) $data['price'] > $maxPrice) {
            throw ValidationException::withMessages([
                'price' => 'Потолок цены для этого предмета — '.number_format($maxPrice, 0, '.', ' ').' ¥. Сделки выше рынка запрещены.',
            ]);
        }

        DB::transaction(function () use ($data, $user, $minStart, $maxPrice): void {
            // Serialize listings per seller so two tabs cannot list the same item twice.
            User::query()->lockForUpdate()->findOrFail($user->id);

            if ($data['item_type'] === AuctionLot::ITEM_PET) {
                $pet = $user->pets()->whereKey($data['item_id'])->lockForUpdate()->first();

                if ($pet === null) {
                    throw ValidationException::withMessages(['item_id' => 'Это не ваш питомец.']);
                }

                if ($pet->is_active) {
                    throw ValidationException::withMessages([
                        'item_id' => 'Нельзя продать активного питомца — сначала переключитесь на другого.',
                    ]);
                }

                if ($pet->is_dead) {
                    throw ValidationException::withMessages(['item_id' => 'Мёртвого питомца нельзя выставить на аукцион.']);
                }

                if ($pet->species?->is_admin_only) {
                    throw ValidationException::withMessages(['item_id' => 'Админ-питомцев нельзя продавать на аукционе.']);
                }
            } else {
                $owned = DB::table('user_skins')
                    ->where('user_id', $user->id)
                    ->where('pet_skin_id', $data['item_id'])
                    ->lockForUpdate()
                    ->first();

                if ($owned === null) {
                    throw ValidationException::withMessages(['item_id' => 'Этот скин вам не принадлежит.']);
                }

                if ((bool) $owned->is_equipped) {
                    throw ValidationException::withMessages(['item_id' => 'Снимите скин перед продажей.']);
                }

                $skin = PetSkin::query()->find($data['item_id']);

                if ($skin === null || $skin->is_admin_only) {
                    throw ValidationException::withMessages(['item_id' => 'Админ-скины нельзя продавать на аукционе.']);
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
                'starting_price' => $data['price'],
                'status' => 'active',
                'bid_count' => 0,
                'ends_at' => now()->addDays((int) config('economy.auction.duration_days', 7)),
            ]);
        });

        return back()->with('success', 'Лот выставлен. Стартовая цена зафиксирована — дальше только ставки.');
    }

    public function bid(Request $request, AuctionLot $lot): RedirectResponse
    {
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'decimal:0,2', 'min:1', 'max:2000000'],
        ], [
            'amount.required' => 'Введите сумму ставки.',
        ]);

        $bidder = $request->user();
        $amount = round((float) $data['amount'], 2);

        $this->ensureMayTrade($bidder);

        try {
            DB::transaction(function () use ($lot, $bidder, $amount): void {
                $locked = AuctionLot::query()->lockForUpdate()->findOrFail($lot->id);

                if ($locked->status !== 'active') {
                    throw new RuntimeException('Лот уже закрыт.');
                }

                if ($locked->isExpired()) {
                    throw new RuntimeException('Время лота истекло.');
                }

                if ($locked->seller_id === $bidder->id) {
                    throw new RuntimeException('Нельзя делать ставку на свой лот.');
                }

                if ((bool) config('economy.auction.block_linked_devices', true)) {
                    $sellerUser = User::query()->find($locked->seller_id);

                    if ($sellerUser !== null && app(DeviceService::class)->linked($bidder, $sellerUser)) {
                        throw new RuntimeException('Ставки между связанными аккаунтами запрещены: обнаружено общее устройство.');
                    }
                }

                $min = $locked->minNextBid();

                if ($amount < $min) {
                    throw new RuntimeException('Минимальная ставка — '.number_format($min, 0, '.', ' ').' ¥.');
                }

                $cap = $this->maxPrice($locked->item_type, (int) $locked->item_id);

                if ($amount > $cap) {
                    throw new RuntimeException('Потолок цены — '.number_format($cap, 0, '.', ' ').' ¥: сделки выше рынка запрещены.');
                }

                $fresh = User::query()->lockForUpdate()->findOrFail($bidder->id);

                // Funds stay in the wallet until the lot is finalised, so reserve
                // them logically: otherwise one wallet could lead many lots at once.
                $committed = (float) AuctionLot::query()
                    ->where('buyer_id', $bidder->id)
                    ->where('status', 'active')
                    ->where('id', '!=', $locked->id)
                    ->sum('price');

                if ((float) $fresh->balance < $committed + $amount) {
                    throw new RuntimeException('Недостаточно свободных ¥: часть баланса уже зарезервирована другими ставками.');
                }

                AuctionBid::create([
                    'auction_lot_id' => $locked->id,
                    'user_id' => $bidder->id,
                    'amount' => $amount,
                ]);

                // Анти-снайпинг: последние 2 минуты продлевают лот.
                $endsAt = $locked->ends_at?->copy();

                if ($endsAt !== null && $endsAt->diffInMinutes(now(), false) > -2) {
                    $endsAt = now()->addMinutes((int) config('economy.auction.anti_snipe_minutes', 2));
                }

                $previousBidder = $locked->buyer_id;

                $locked->forceFill([
                    'price' => $amount,
                    'buyer_id' => $bidder->id,
                    'bid_count' => $locked->bid_count + 1,
                    'ends_at' => $endsAt ?? now()->addDays((int) config('economy.auction.duration_days', 7)),
                ])->save();

                if ($previousBidder !== null && $previousBidder !== $bidder->id) {
                    app(NotificationService::class)->push(
                        $previousBidder,
                        'auction_outbid',
                        'Ставку перебили',
                        "Лот «{$this->itemName($locked)}» теперь стоит ".number_format($amount, 0, '.', ' ').' ¥. Ваша ставка больше не лидирует.',
                    );
                }
            });
        } catch (RuntimeException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        return back()->with('success', 'Ставка принята. Вы лидируете в этом лоте.');
    }

    public function cancel(Request $request, AuctionLot $lot): RedirectResponse
    {
        abort_unless($lot->seller_id === $request->user()?->id, 403);

        $cancelled = DB::transaction(function () use ($lot): bool {
            $locked = AuctionLot::query()->lockForUpdate()->find($lot->id);

            if ($locked === null || $locked->status !== 'active' || $locked->bid_count > 0) {
                return false;
            }

            $locked->forceFill(['status' => 'cancelled'])->save();

            return true;
        });

        if (! $cancelled) {
            return back()->with('error', 'Этот лот уже нельзя отменить или по нему есть ставки.');
        }

        return back()->with('success', 'Лот снят с продажи.');
    }

    /**
     * Закрывает истёкшие лоты: победитель получает предмет, продавец — юани.
     * Если ставок не было, лот просто отменяется.
     */
    public function finalizeExpiredLots(): void
    {
        $expired = AuctionLot::query()
            ->active()
            ->whereNotNull('ends_at')
            ->where('ends_at', '<=', now())
            ->get();

        foreach ($expired as $lot) {
            DB::transaction(function () use ($lot): void {
                $locked = AuctionLot::query()->lockForUpdate()->find($lot->id);

                if ($locked === null || $locked->status !== 'active') {
                    return;
                }

                if ($locked->buyer_id === null || $locked->bid_count === 0) {
                    $locked->forceFill(['status' => 'cancelled'])->save();

                    return;
                }

                $buyer = User::query()->lockForUpdate()->find($locked->buyer_id);
                $seller = User::query()->lockForUpdate()->find($locked->seller_id);
                $amount = (float) $locked->price;

                if ($buyer !== null && $seller !== null
                    && (bool) config('economy.auction.block_linked_devices', true)
                    && app(DeviceService::class)->linked($buyer, $seller)) {
                    $locked->forceFill(['status' => 'cancelled'])->save();

                    app(NotificationService::class)->push(
                        $seller->id,
                        'auction_blocked',
                        'Лот отменён',
                        'Сделка отменена: покупатель и продавец используют одно устройство. Торговля между связанными аккаунтами запрещена.',
                    );

                    return;
                }

                if ($buyer === null || $seller === null || (float) $buyer->balance < $amount) {
                    $locked->forceFill(['status' => 'cancelled'])->save();

                    return;
                }

                if ($locked->item_type === AuctionLot::ITEM_PET) {
                    $sellerStillOwns = Pet::query()
                        ->whereKey($locked->item_id)
                        ->where('user_id', $seller->id)
                        ->exists();
                } else {
                    $sellerStillOwns = DB::table('user_skins')
                        ->where('user_id', $seller->id)
                        ->where('pet_skin_id', $locked->item_id)
                        ->exists();

                    $buyerAlreadyOwns = DB::table('user_skins')
                        ->where('user_id', $buyer->id)
                        ->where('pet_skin_id', $locked->item_id)
                        ->exists();
                }

                if (! $sellerStillOwns || (isset($buyerAlreadyOwns) && $buyerAlreadyOwns)) {
                    $locked->forceFill(['status' => 'cancelled'])->save();

                    app(NotificationService::class)->push(
                        $seller->id,
                        'auction_blocked',
                        'Лот отменён',
                        'Сделка отменена: предмет больше не принадлежит продавцу или уже есть у покупателя.',
                    );

                    return;
                }

                $reference = $this->referenceValue($locked->item_type, (int) $locked->item_id);
                $baseFee = $amount * ((float) config('economy.auction.fee_percent', 0) / 100);
                $washFee = max(0.0, $amount - $reference) * ((float) config('economy.auction.wash_fee_percent', 0) / 100);
                $fee = min(round($baseFee + $washFee, 2), round($amount * 0.9, 2));

                $buyer->decrement('balance', $amount);
                $seller->increment('balance', $amount - $fee);

                $this->transfer($locked, $seller->id, $buyer->id);

                $locked->forceFill(['status' => 'sold', 'buyer_id' => $buyer->id])->save();

                $name = $this->itemName($locked);
                $service = app(NotificationService::class);

                $service->push(
                    $buyer->id,
                    'auction_won',
                    'Лот ваш',
                    "Вы выиграли лот «{$name}» за ".number_format($amount, 0, '.', ' ').' ¥.',
                );
                $service->push(
                    $seller->id,
                    'auction_sold',
                    'Лот продан',
                    "Лот «{$name}» продан за ".number_format($amount, 0, '.', ' ').' ¥ (комиссия '.number_format($fee, 0, '.', ' ').' ¥).',
                );
            });
        }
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

        $bids = AuctionBid::query()
            ->where('auction_lot_id', $lot->id)
            ->with('user:id,name')
            ->orderByDesc('amount')
            ->limit(3)
            ->get()
            ->map(fn (AuctionBid $bid): array => [
                'name' => $bid->user?->name ?? 'Архитектор',
                'amount' => (float) $bid->amount,
            ]);

        $isLeader = $lot->buyer_id === $userId;

        return [
            'id' => $lot->id,
            'item_type' => $lot->item_type,
            'price' => (float) $lot->price,
            'starting_price' => (float) ($lot->starting_price ?? $lot->price),
            'item_rarity' => $this->itemRarity($lot->item_type, (int) $lot->item_id),
            'min_start' => (int) config(
                'economy.auction.'.($lot->item_type === AuctionLot::ITEM_SKIN ? 'min_start_skin' : 'min_start').'.'.$this->itemRarity($lot->item_type, (int) $lot->item_id),
                500,
            ),
            'min_next_bid' => $lot->minNextBid(),
            'reference_value' => $this->referenceValue($lot->item_type, (int) $lot->item_id),
            'max_price' => $this->maxPrice($lot->item_type, (int) $lot->item_id),
            'bid_count' => $lot->bid_count,
            'is_leader' => $isLeader,
            'can_cancel' => $lot->seller_id === $userId && $lot->bid_count === 0,
            'ends_at' => $lot->ends_at?->toIso8601String(),
            'bids' => $bids,
            'seller_id' => $lot->seller_id,
            'seller_name' => $lot->seller?->name ?? 'Неизвестный архитектор',
            'is_mine' => $lot->seller_id === $userId,
            'name' => $pet?->name ?? $skin?->name ?? 'Предмет удалён',
            'subtitle' => $isPet
                ? (($pet?->type ?? 'pet').' · Lv. '.($pet?->level ?? 1))
                : ($this->typeLabel($skin?->type ?? 'skin').' · '.$this->rarityLabel($skin?->rarity ?? 'common')),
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
            ->where(fn ($query) => $query
                ->whereNull('species_id')
                ->orWhereHas('species', fn ($species) => $species->where('is_admin_only', false)))
            ->get()
            ->map(fn (Pet $pet): array => [
                'value' => 'pet:'.$pet->id,
                'label' => "{$pet->name} (питомец · Lv. {$pet->level})",
                'rarity' => $pet->species?->rarity ?? 'common',
                'min_start' => (int) config('economy.auction.min_start.'.($pet->species?->rarity ?? 'common'), 500),
                'max_price' => $this->maxPrice(AuctionLot::ITEM_PET, (int) $pet->id),
            ]);

        $skins = $user->skins()
            ->wherePivot('is_equipped', false)
            ->where('pet_skins.is_admin_only', false)
            ->get()
            ->filter(fn (PetSkin $skin): bool => ! in_array($skin->id, $listedSkins, true))
            ->map(fn (PetSkin $skin): array => [
                'value' => 'skin:'.$skin->id,
                'label' => "{$skin->name} (".$this->typeLabel($skin->type).' · '.$this->rarityLabel($skin->rarity).')',
                'accent' => $accents[$skin->name] ?? '#22d3ee',
                'rarity' => $skin->rarity,
                'min_start' => (int) config('economy.auction.min_start_skin.'.$skin->rarity, 400),
                'max_price' => $this->maxPrice(AuctionLot::ITEM_SKIN, (int) $skin->id),
            ]);

        return $pets->concat($skins)->values()->all();
    }

    private function itemName(AuctionLot $lot): string
    {
        if ($lot->item_type === AuctionLot::ITEM_PET) {
            return Pet::find($lot->item_id)?->name ?? 'Питомец';
        }

        return PetSkin::find($lot->item_id)?->name ?? 'Скин';
    }

    /**
     * Торговый ценз: новые аккаунты сначала должны сдать заказ.
     */
    private function ensureMayTrade(User $user): void
    {
        if ($user->role === 'admin') {
            return;
        }

        $min = (int) config('economy.auction.min_completed_orders', 1);

        if ($min <= 0) {
            return;
        }

        $completed = $user->orders()->where('status', 'completed')->count();

        if ($completed < $min) {
            throw ValidationException::withMessages([
                'auction' => 'Чтобы торговать на аукционе, сдайте хотя бы один заказ — так новые аккаунты не могут перекачивать стартовый капитал.',
            ]);
        }
    }

    private function referenceValue(string $itemType, int $itemId): float
    {
        $rarity = $this->itemRarity($itemType, $itemId);

        if ($itemType === AuctionLot::ITEM_PET) {
            return (float) config("rarity.shop_prices.{$rarity}", 500);
        }

        return (float) config("economy.auction.skin_values.{$rarity}", 500);
    }

    private function maxPrice(string $itemType, int $itemId): float
    {
        $multiplier = max(1, (float) config('economy.auction.max_price_multiplier', 3));

        return round($this->referenceValue($itemType, $itemId) * $multiplier, 2);
    }

    private function itemRarity(string $itemType, int $itemId): string
    {
        if ($itemType === AuctionLot::ITEM_PET) {
            return Pet::with('species')->find($itemId)?->species?->rarity ?? 'common';
        }

        return PetSkin::find($itemId)?->rarity ?? 'common';
    }

    private function typeLabel(string $type): string
    {
        return match ($type) {
            'hat' => 'шляпа',
            'glasses' => 'очки',
            'collar' => 'ошейник',
            default => $type,
        };
    }

    private function rarityLabel(string $rarity): string
    {
        return match ($rarity) {
            'common' => 'обычный',
            'rare' => 'редкий',
            'epic' => 'эпический',
            'legendary' => 'легендарный',
            default => $rarity,
        };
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
