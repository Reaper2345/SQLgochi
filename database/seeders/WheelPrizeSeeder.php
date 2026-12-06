<?php

namespace Database\Seeders;

use App\Models\PetSkin;
use App\Models\WheelPrize;
use Illuminate\Database\Seeder;

class WheelPrizeSeeder extends Seeder
{
    /** Higher tier = rarer on the skin wheel. */
    private const WEIGHTS = [
        'common' => 30,
        'rare' => 15,
        'epic' => 6,
        'legendary' => 2,
    ];

    public function run(): void
    {
        $skinIds = PetSkin::query()->pluck('id')->all();

        // Remove only stale prizes whose skin no longer exists; keep custom prizes.
        WheelPrize::where('wheel_slug', 'skins')
            ->whereNotIn('prize_id', $skinIds)
            ->delete();

        foreach (PetSkin::orderBy('id')->get() as $skin) {
            WheelPrize::firstOrCreate(
                [
                    'wheel_slug' => 'skins',
                    'prize_type' => 'skin',
                    'prize_id' => $skin->id,
                ],
                [
                    'weight' => self::WEIGHTS[$skin->rarity] ?? 10,
                    'is_active' => true,
                ],
            );
        }
    }
}
