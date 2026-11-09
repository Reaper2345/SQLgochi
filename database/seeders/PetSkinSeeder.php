<?php

namespace Database\Seeders;

use App\Models\PetSkin;
use Illuminate\Database\Seeder;

class PetSkinSeeder extends Seeder
{
    public function run(): void
    {
        foreach (config('skins', []) as $key => $skin) {
            PetSkin::updateOrCreate(
                ['name' => $skin['name']],
                [
                    'type' => $skin['type'],
                    'rarity' => $skin['rarity'],
                    'image_path' => $skin['image_path'],
                ],
            );
        }
    }
}
