<?php

namespace Database\Seeders;

use App\Models\PetSpecies;
use Illuminate\Database\Seeder;

class AdmHamEgpSeeder extends Seeder
{
    public function run(): void
    {
        PetSpecies::updateOrCreate(
            ['slug' => 'adm-ham-egp'],
            [
                'name' => 'AA24',
                'rarity' => 'legendary',
                'description' => 'Хомяк-фараон на золотом троне. Выдаётся только администрацией.',
                'sprite_type' => 'adm_ham_egp',
                'sort_order' => 99,
                'is_active' => true,
                'is_admin_only' => true,
            ],
        );
    }
}
