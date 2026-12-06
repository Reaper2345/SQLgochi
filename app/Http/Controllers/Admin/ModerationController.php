<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuctionLot;
use App\Models\Pet;
use App\Models\PetSkin;
use App\Models\UserDevice;
use App\Services\DeviceService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ModerationController extends Controller
{
    public function index(Request $request, DeviceService $devices): Response
    {
        $showAll = $request->boolean('all');

        $lots = AuctionLot::query()
            ->where('status', 'sold')
            ->with([
                'seller:id,name,email,is_banned,created_at',
                'buyer:id,name,email,is_banned,created_at',
            ])
            ->latest('updated_at')
            ->limit(80)
            ->get();

        $rows = $lots->map(function (AuctionLot $lot) use ($devices): ?array {
            $reference = $this->referenceValue($lot);
            $pairCount = AuctionLot::query()
                ->where('status', 'sold')
                ->where('seller_id', $lot->seller_id)
                ->where('buyer_id', $lot->buyer_id)
                ->count();

            $flags = [];

            if ($lot->seller !== null && $lot->buyer !== null && $devices->linked($lot->seller, $lot->buyer)) {
                $flags[] = 'linked_device';
            }

            if ($reference > 0 && (float) $lot->price > $reference) {
                $flags[] = 'above_market';
            }

            $cap = $reference * (float) config('economy.auction.max_price_multiplier', 3);

            if ($cap > 0 && (float) $lot->price >= $cap * 0.9) {
                $flags[] = 'near_cap';
            }

            if ($pairCount >= 2) {
                $flags[] = 'repeat_pair';
            }

            if ($flags === []) {
                return null;
            }

            return [
                'id' => $lot->id,
                'name' => $this->itemName($lot),
                'item_type' => $lot->item_type,
                'rarity' => $this->rarity($lot),
                'price' => (float) $lot->price,
                'reference' => $reference,
                'flags' => $flags,
                'pair_count' => $pairCount,
                'occurred_at' => $lot->updated_at?->toIso8601String(),
                'seller' => $this->userData($lot->seller, $devices),
                'buyer' => $this->userData($lot->buyer, $devices),
            ];
        })->filter()->values();

        return Inertia::render('Admin/Moderation', [
            'trades' => $showAll ? $this->allTrades($lots, $devices) : $rows,
            'showAll' => $showAll,
        ]);
    }

    /**
     * @param  \Illuminate\Support\Collection<int, AuctionLot>  $lots
     * @return array<int, array<string, mixed>>
     */
    private function allTrades($lots, DeviceService $devices): array
    {
        return $lots->map(function (AuctionLot $lot) use ($devices): array {
            $reference = $this->referenceValue($lot);

            return [
                'id' => $lot->id,
                'name' => $this->itemName($lot),
                'item_type' => $lot->item_type,
                'rarity' => $this->rarity($lot),
                'price' => (float) $lot->price,
                'reference' => $reference,
                'flags' => [],
                'pair_count' => 0,
                'occurred_at' => $lot->updated_at?->toIso8601String(),
                'seller' => $this->userData($lot->seller, $devices),
                'buyer' => $this->userData($lot->buyer, $devices),
            ];
        })->values()->all();
    }

    /**
     * @return array<string, mixed>|null
     */
    private function userData(?\App\Models\User $user, DeviceService $devices): ?array
    {
        if ($user === null) {
            return null;
        }

        $devicesList = UserDevice::query()
            ->where('user_id', $user->id)
            ->latest('last_seen_at')
            ->limit(5)
            ->get()
            ->map(fn (UserDevice $device): array => [
                'device_id' => $device->device_id,
                'ip' => $device->ip,
                'user_agent' => $device->user_agent,
                'last_seen_at' => $device->last_seen_at?->toIso8601String(),
            ])
            ->values()
            ->all();

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'is_banned' => (bool) $user->is_banned,
            'registered_at' => $user->created_at?->toIso8601String(),
            'linked_accounts' => $devices->linkedUserIds($user),
            'devices' => $devicesList,
        ];
    }

    private function itemName(AuctionLot $lot): string
    {
        return $lot->item_type === AuctionLot::ITEM_PET
            ? (Pet::find($lot->item_id)?->name ?? 'Питомец')
            : (PetSkin::find($lot->item_id)?->name ?? 'Скин');
    }

    private function rarity(AuctionLot $lot): string
    {
        return $lot->item_type === AuctionLot::ITEM_PET
            ? (Pet::with('species')->find($lot->item_id)?->species?->rarity ?? 'common')
            : (PetSkin::find($lot->item_id)?->rarity ?? 'common');
    }

    private function referenceValue(AuctionLot $lot): float
    {
        $rarity = $this->rarity($lot);

        return $lot->item_type === AuctionLot::ITEM_PET
            ? (float) config("rarity.shop_prices.{$rarity}", 500)
            : (float) config("economy.auction.skin_values.{$rarity}", 500);
    }
}
