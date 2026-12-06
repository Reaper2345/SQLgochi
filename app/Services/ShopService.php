<?php

namespace App\Services;

use App\Models\Inventory;
use App\Models\Pet;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * NPC pet shop: buys add to the inventory, using an item feeds the active pet.
 */
class ShopService
{
    /**
     * @return array<string, array<string, mixed>>
     */
    public function items(): array
    {
        return config('shop.items', []);
    }

    /**
     * @return array<string, mixed>|null
     */
    public function item(string $key): ?array
    {
        $item = config("shop.items.{$key}");

        return is_array($item) ? $item : null;
    }

    /**
     * @return array{item: array<string, mixed>, quantity: int, balance: float}
     *
     * @throws RuntimeException
     */
    public function buy(User $user, string $key): array
    {
        $item = $this->item($key);

        if ($item === null) {
            throw new RuntimeException('Такого товара нет в магазине.');
        }

        return DB::transaction(function () use ($user, $key, $item): array {
            $locked = User::query()->lockForUpdate()->findOrFail($user->id);
            $price = (int) $item['price'];

            if ((float) $locked->balance < $price) {
                throw new RuntimeException('Недостаточно ¥ для покупки.');
            }

            $locked->decrement('balance', $price);

            $row = $locked->inventory()->firstOrNew(['item_type' => $key]);
            $row->quantity = (int) ($row->quantity ?? 0) + 1;
            $row->save();

            return [
                'item' => $item,
                'quantity' => (int) $row->quantity,
                'balance' => (float) $locked->fresh()->balance,
            ];
        });
    }

    /**
     * @return array{message: string, quantity: int}
     *
     * @throws RuntimeException
     */
    public function consume(User $user, Inventory $inventory, ?Pet $pet): array
    {
        return DB::transaction(function () use ($user, $inventory, $pet): array {
            $locked = Inventory::query()->lockForUpdate()->find($inventory->id);

            if ($locked === null || $locked->user_id !== $user->id) {
                throw new RuntimeException('Это не ваш предмет.');
            }

            if ($locked->quantity < 1) {
                throw new RuntimeException('Предмет закончился.');
            }

            $item = $this->item((string) $locked->item_type);

            if ($item === null) {
                throw new RuntimeException('Неизвестный предмет.');
            }

            if ($pet === null) {
                throw new RuntimeException('Сначала активируйте питомца.');
            }

            $lockedPet = Pet::query()->lockForUpdate()->find($pet->id);

            if ($lockedPet === null || $lockedPet->user_id !== $user->id) {
                throw new RuntimeException('Сначала активируйте питомца.');
            }

            $hunger = (int) ($item['effect']['hunger'] ?? 0);
            $happiness = (int) ($item['effect']['happiness'] ?? 0);

            $lockedPet->hunger = max(0, min(100, $lockedPet->hunger + $hunger));
            $lockedPet->happiness = max(0, min(100, $lockedPet->happiness + $happiness));
            $lockedPet->save();

            $locked->quantity = max(0, $locked->quantity - 1);

            if ($locked->quantity === 0) {
                $locked->delete();
            } else {
                $locked->save();
            }

            $parts = [];

            if ($hunger > 0) {
                $parts[] = "голод +{$hunger}";
            }

            if ($happiness > 0) {
                $parts[] = "настроение +{$happiness}";
            }

            return [
                'message' => "{$item['name']}: ".implode(', ', $parts).'.',
                'quantity' => (int) $locked->quantity,
            ];
        });
    }
}
