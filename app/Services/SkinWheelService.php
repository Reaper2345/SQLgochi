<?php

namespace App\Services;

use App\Models\PetSkin;
use App\Models\User;
use App\Models\WheelPrize;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Dedicated skin wheel. Prizes live in `wheel_prizes` (wheel_slug = "skins")
 * and are drawn weight-proportionally. Cost and grant mechanics mirror
 * WheelService: Yuan is deducted up front and the cosmetic lands in the
 * player's wardrobe (`user_skins`), which is the existing skin inventory.
 */
class SkinWheelService
{
    public const WHEEL_SLUG = 'skins';

    public function costFor(User $user): int
    {
        $discount = app(SkillService::class)->effect($user, 'wheel_discount');

        return max(10, (int) floor($this->cost() * (1 - $discount)));
    }

    public function cost(): int
    {
        return (int) config('wheel.skins_cost', 150);
    }

    /** Effective pity threshold after the player's pity_boost skill. */
    public function pityThreshold(User $user): int
    {
        return max(
            3,
            (int) config('economy.wheel_pity.skins', 10)
                - (int) app(SkillService::class)->effect($user, 'pity_boost'),
        );
    }

    /**
     * @return Collection<int, WheelPrize>
     */
    public function prizes(): Collection
    {
        $adminOnly = PetSkin::query()->where('is_admin_only', true)->pluck('id')->all();

        return WheelPrize::wheel(self::WHEEL_SLUG)
            ->orderBy('id')
            ->get()
            ->reject(fn (WheelPrize $prize): bool => in_array((int) $prize->prize_id, $adminOnly, true))
            ->values();
    }

    /**
     * @return array{prize: WheelPrize, skin: PetSkin}
     */
    public function spin(User $user): array
    {
        return DB::transaction(function () use ($user): array {
            $locked = User::query()->lockForUpdate()->findOrFail($user->id);
            $cost = $this->costFor($locked);

            if ((float) $locked->balance < $cost) {
                throw new RuntimeException('Недостаточно ¥ для прокрутки колеса скинов.');
            }

            $prize = $this->roll();

            if ($prize === null) {
                throw new RuntimeException('Колесо скинов пусто.');
            }

            $skin = PetSkin::find($prize->prize_id);

            if ($skin === null) {
                throw new RuntimeException('Приз колеса ссылается на несуществующий скин.');
            }

            $threshold = $this->pityThreshold($locked);
            $pity = (int) $locked->skins_wheel_pity + 1;

            if ($pity >= $threshold) {
                $forced = $this->rarestPrize();

                if ($forced !== null) {
                    $prize = $forced;
                    $skin = PetSkin::find($prize->prize_id) ?? $skin;
                }

                $pity = 0;
            } elseif (($skin->rarity ?? 'common') !== 'common') {
                $pity = 0;
            }

            $alreadyOwned = $locked->skins()->whereKey($skin->id)->exists();

            $locked->forceFill(['skins_wheel_pity' => $pity])->save();
            $locked->decrement('balance', $cost);

            if ($alreadyOwned) {
                // Refund exactly what was paid: a discounted spin must never become a money printer.
                $locked->increment('balance', $cost);
            } else {
                $locked->skins()->syncWithoutDetaching([$skin->id => ['is_equipped' => false]]);
            }

            return ['prize' => $prize, 'skin' => $skin, 'duplicate' => $alreadyOwned];
        });
    }

    private function rarestPrize(): ?WheelPrize
    {
        $rank = ['common' => 0, 'rare' => 1, 'epic' => 2, 'legendary' => 3];
        $best = null;
        $bestScore = -1;

        foreach ($this->prizes() as $prize) {
            $skin = PetSkin::find($prize->prize_id);
            $score = $rank[$skin->rarity ?? 'common'] ?? 0;

            if ($score > $bestScore) {
                $best = $prize;
                $bestScore = $score;
            }
        }

        return $best;
    }

    private function roll(): ?WheelPrize
    {
        $prizes = $this->prizes();

        if ($prizes->isEmpty()) {
            return null;
        }

        $total = (int) $prizes->sum('weight');

        if ($total <= 0) {
            return null;
        }

        $roll = random_int(1, $total);
        $running = 0;

        foreach ($prizes as $prize) {
            $running += (int) $prize->weight;

            if ($roll <= $running) {
                return $prize;
            }
        }

        return $prizes->last();
    }
}
