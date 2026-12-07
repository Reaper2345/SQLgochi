<?php

namespace App\Services;

use App\Models\PetSpecies;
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

    public function costFor(User $user): int
    {
        $discount = app(SkillService::class)->effect($user, 'wheel_discount');

        return max(10, (int) floor($this->cost() * (1 - $discount)));
    }

    public function cost(): int
    {
        return (int) config('wheel.cost', 100);
    }

    /** Effective pity threshold after the player's pity_boost skill. */
    public function pityThreshold(User $user): int
    {
        return max(
            3,
            (int) config('economy.wheel_pity.main', 12)
                - (int) app(SkillService::class)->effect($user, 'pity_boost'),
        );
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
        $cost = $this->costFor($user);

        return DB::transaction(function () use ($user, $cost): array {
            $locked = User::query()->lockForUpdate()->findOrFail($user->id);

            if ((float) $locked->balance < $cost) {
                throw new RuntimeException('Недостаточно ¥ для прокрутки колеса.');
            }

            $locked->decrement('balance', $cost);

            ['index' => $index, 'segment' => $segment] = $this->roll();

            // Pity: после N прокруток без питомца выдаём его гарантированно.
            $threshold = $this->pityThreshold($locked);
            $pity = (int) $locked->wheel_pity + 1;

            if ($pity >= $threshold) {
                $forced = $this->rarestSegment();
                $segment = $forced['segment'];
                $index = $forced['index'];
                $pity = 0;
            } elseif (($segment['type'] ?? null) === 'pet') {
                $pity = 0;
            }

            $locked->forceFill(['wheel_pity' => $pity])->save();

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
     * Самый редкий сегмент — для pity-гарантии.
     *
     * @return array{index: int, segment: array<string, mixed>}
     */
    private function rarestSegment(): array
    {
        // Pity обещает именно питомца, поэтому сначала ищем pet-сегмент.
        foreach ($this->segments() as $index => $segment) {
            if (($segment['type'] ?? null) === 'pet') {
                return ['index' => $index, 'segment' => (array) $segment];
            }
        }

        $rank = ['common' => 0, 'rare' => 1, 'epic' => 2, 'legendary' => 3];
        $bestIndex = 0;
        $best = null;

        foreach ($this->segments() as $index => $segment) {
            $score = $rank[$segment['rarity'] ?? 'common'] ?? 0;

            if ($best === null || $score > ($rank[$best['rarity'] ?? 'common'] ?? 0)) {
                $best = $segment;
                $bestIndex = $index;
            }
        }

        return ['index' => $bestIndex, 'segment' => (array) $best];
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

            case 'pet':
                $species = $this->drawSpecies();

                if ($species === null) {
                    return 'Питомец не найден.';
                }

                $owned = $user->pets()->where('species_id', $species->id)->count();
                $pet = $user->pets()->create([
                    'species_id' => $species->id,
                    'type' => $species->sprite_type,
                    'name' => $species->name.' '.($owned + 1),
                    'hunger' => 60,
                    'happiness' => 60,
                    'level' => 1,
                    'experience' => 0,
                    'is_active' => false,
                    'is_dead' => false,
                ]);

                return "Новый питомец: {$pet->name} ({$species->rarity}). Активируйте его на странице Pets.";
        }

        return 'Пусто.';
    }

    /**
     * Draws an active species, weighted by its rarity tier.
     */
    public function drawSpecies(): ?PetSpecies
    {
        $weights = (array) config('rarity.drop_weights', []);
        $species = PetSpecies::where('is_active', true)->where('is_admin_only', false)->get();

        $pool = $species
            ->map(fn (PetSpecies $row): array => [
                'species' => $row,
                'weight' => max(0, (int) ($weights[$row->rarity] ?? 0)),
            ])
            ->filter(fn (array $entry): bool => $entry['weight'] > 0)
            ->values();

        if ($pool->isEmpty()) {
            return null;
        }

        $roll = random_int(1, (int) $pool->sum('weight'));
        $running = 0;

        foreach ($pool as $entry) {
            $running += $entry['weight'];

            if ($roll <= $running) {
                return $entry['species'];
            }
        }

        return $pool->last()['species'];
    }
}
