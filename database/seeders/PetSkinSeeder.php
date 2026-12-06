<?php

namespace Database\Seeders;

use App\Models\PetSkin;
use Illuminate\Database\Seeder;

class PetSkinSeeder extends Seeder
{
    public function run(): void
    {
        foreach (config('skins', []) as $skin) {
            PetSkin::updateOrCreate(
                ['image_path' => $skin['image_path']],
                [
                    'name' => $skin['name'],
                    'type' => $skin['type'],
                    'layer_type' => $skin['layer_type'],
                    'rarity' => $skin['rarity'],
                    'svg_content' => $skin['svg'],
                ],
            );
        }
    }
}
