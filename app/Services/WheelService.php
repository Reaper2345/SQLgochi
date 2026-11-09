<?php

namespace App\Services;

use App\Models\PetSkin;
use App\Models\User;
use App\Models\WheelSpin;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * The Wheel of Fortune: costs Yuan, awards one weighted prize.
 */
class WheelService
{
    private const PET_LABELS = [
        'kitten' => 'Kitten',
        'cat' => 'Cat',
        'matted_cat' => 'Matted Cat',
        'hamster' => 'Hamster',
        'dog' => 'Dog',
    ];

    /**
     * @return array<int, array<string, mixed>>
     */
    public function segments(): array
    {
        return config('wheel.segments', []);
    }

    public function cost(): int
    {
        return (int) config('wheel.cost', 100);
    }

    /**
     * @return array{index: int, segment: array<string, mixed>}
     */
    public function roll(): array
    {
        $segments = $this->segments();
        $total = (int) array_sum(array_map(fn (array $segment): int => (int) $segment['weight'], $segments));

        if ($segments === [] || $total <= 0) {
            throw new RuntimeException('Колесо не настроено.');
        }

        $ticket = random_int(1, $total);
        $cursor = 0;

        foreach ($segments as $index => $segment) {
            $cursor += (int) $segment['weight'];

            if ($ticket <= $cursor) {
                return ['index' => $index, 'segment' => $segment];
            }
        }

        return ['index' => 0, 'segment' => $segments[0]];
    }

    /**
     * @return array{index: int, prize: array<string, mixed>, balance: float, detail: string}
     *
     * @throws RuntimeException when the player cannot afford a spin
     */
    public function spin(User $user): array
    {
        $cost = $this->cost();

        return DB::transaction(function () use ($user, $cost): array {
            $locked = User::query()->lockForUpdate()->findOrFail($user->id);

            if ((float) $locked->balance < $cost) {
                throw new RuntimeException('Недостаточно ¥ для прокрутки колеса.');
            }

            $locked->decrement('balance', $cost);

            ['index' => $index, 'segment' => $segment] = $this->roll();
            $detail = $this->grant($locked, $segment);

            WheelSpin::create([
                'user_id' => $locked->id,
                'prize_key' => $segment['key'],
                'prize_label' => $segment['label'],
                'prize_type' => $segment['type'],
                'rarity' => $segment['rarity'],
                'cost' => $cost,
                'payload' => $segment,
            ]);

            return [
                'index' => $index,
                'balance' => (float) $locked->fresh()->balance,
                'detail' => $detail,
                'prize' => [
                    'key' => $segment['key'],
                    'label' => $segment['label'],
                    'type' => $segment['type'],
                    'rarity' => $segment['rarity'],
                ],
            ];
        });
    }

    /**
     * Applies a prize to the player and returns a human-readable sentence.
     */
    private function grant(User $user, array $segment): string
    {
        switch ($segment['type']) {
            case 'coins':
                $amount = (int) $segment['amount'];
                $user->increment('balance', $amount);

                return "Начислено {$amount} ¥.";

            case 'item':
                $item = $segment['item'];
                $quantity = (int) ($segment['quantity'] ?? 1);
                $row = $user->inventory()->firstOrNew(['item_type' => $item]);
                $row->quantity = (int) ($row->quantity ?? 0) + $quantity;
                $row->save();

                $name = config("shop.items.{$item}.name", $item);

                return "Получено: {$name} ×{$quantity}.";

            case 'skin':
                $skin = $this->skinFor((string) $segment['skin']);
                $user->skins()->syncWithoutDetaching([$skin->id => ['is_equipped' => false]]);

                return "Скин «{$skin->name}» добавлен в гардероб.";

            case 'pet':
                $type = (string) $segment['pet'];
                $owned = $user->pets()->where('type', $type)->count();
                $pet = $user->pets()->create([
                    'type' => $type,
                    'name' => (self::PET_LABELS[$type] ?? 'Companion').' '.($owned + 2),
                    'hunger' => 60,
                    'happiness' => 60,
                    'level' => 1,
                    'experience' => 0,
                    'is_active' => false,
                    'is_dead' => false,
                ]);

                return "Новый питомец: {$pet->name}. Активируйте его на странице Pets.";
        }

        return 'Пусто.';
    }

    /**
     * Skins are seeded from config, but the wheel stays functional even if a
     * fresh install skipped the seeder.
     */
    private function skinFor(string $key): PetSkin
    {
        $definition = config("skins.{$key}");

        if (! is_array($definition)) {
            throw new RuntimeException("Unknown skin: {$key}");
        }

        return PetSkin::firstOrCreate(
            ['name' => $definition['name']],
            [
                'type' => $definition['type'],
                'rarity' => $definition['rarity'],
                'image_path' => $definition['image_path'],
            ],
        );
    }
}
