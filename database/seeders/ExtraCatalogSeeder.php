<?php

namespace Database\Seeders;

use App\Models\PetSkin;
use App\Models\PetSpecies;
use Illuminate\Database\Seeder;

class ExtraCatalogSeeder extends Seeder
{
    public function run(): void
    {
        $skins = [
            [
                'name' => 'Неоновый козырёк',
                'type' => 'hat',
                'layer_type' => 'hat',
                'rarity' => 'rare',
                'svg' => '<path d="M58 62 Q66 34 100 34 Q134 34 142 62 L142 70 L58 70 Z" fill="#123044" stroke="#39d0ff" stroke-width="3"/><path d="M58 62 Q100 74 142 62" stroke="#39d0ff" stroke-width="3" fill="none"/><rect x="108" y="42" width="22" height="6" rx="3" fill="#39d0ff"/>',
            ],
            [
                'name' => 'Очки EXPLAIN',
                'type' => 'glasses',
                'layer_type' => 'glasses',
                'rarity' => 'epic',
                'svg' => '<rect x="66" y="66" width="28" height="18" rx="5" fill="rgba(57,208,255,0.12)" stroke="#39d0ff" stroke-width="3"/><rect x="106" y="66" width="28" height="18" rx="5" fill="rgba(57,208,255,0.12)" stroke="#39d0ff" stroke-width="3"/><path d="M94 74 h12" stroke="#39d0ff" stroke-width="3"/><path d="M66 70 L56 66 M134 70 L144 66" stroke="#39d0ff" stroke-width="2.5"/>',
            ],
            [
                'name' => 'Ошейник транзакции',
                'type' => 'collar',
                'layer_type' => 'collar',
                'rarity' => 'rare',
                'svg' => '<path d="M60 146 Q100 166 140 146" fill="none" stroke="#9caf8e" stroke-width="8" stroke-linecap="round"/><circle cx="100" cy="158" r="5" fill="#9caf8e"/><path d="M100 163 v10" stroke="#9caf8e" stroke-width="2.5"/><rect x="94" y="173" width="12" height="8" rx="2" fill="#c9a961"/>',
            ],
            [
                'name' => 'Пиджак архитектора',
                'type' => 'shirt',
                'layer_type' => 'shirt',
                'rarity' => 'epic',
                'svg' => '<path d="M64 112 L82 103 Q100 112 118 103 L136 112 L130 152 Q100 162 70 152 Z" fill="#1c2430" stroke="#c9a961" stroke-width="2.5"/><path d="M82 103 L100 124 L118 103" fill="none" stroke="#c9a961" stroke-width="2"/><path d="M100 124 v28" stroke="#c9a961" stroke-width="2"/><circle cx="100" cy="134" r="2" fill="#c9a961"/><circle cx="100" cy="144" r="2" fill="#c9a961"/>',
            ],
        ];

        foreach ($skins as $index => $skin) {
            PetSkin::updateOrCreate(
                ['name' => $skin['name']],
                [
                    'type' => $skin['type'],
                    'layer_type' => $skin['layer_type'],
                    'rarity' => $skin['rarity'],
                    'is_admin_only' => false,
                    'image_path' => 'skins/extra-'.$index.'.svg',
                    'svg_content' => $skin['svg'],
                ],
            );
        }

        $species = [
            [
                'slug' => 'hash-hound',
                'name' => 'Хэш-Хаунд',
                'rarity' => 'rare',
                'description' => 'Ищет совпадения по хэшу быстрее, чем вы допишете WHERE.',
                'sprite_type' => 'dog',
                'sort_order' => 20,
            ],
            [
                'slug' => 'deadlock',
                'name' => 'Дедлок',
                'rarity' => 'epic',
                'description' => 'Замирает между двумя транзакциями и ждёт, пока вы разрулите конфликт.',
                'sprite_type' => 'matted_cat',
                'sort_order' => 21,
            ],
            [
                'slug' => 'cache-hamster',
                'name' => 'Кэш-Хомяк',
                'rarity' => 'common',
                'description' => 'Прячет горячие строки за щеками и отдаёт их за один SELECT.',
                'sprite_type' => 'hamster',
                'sort_order' => 22,
            ],
        ];

        foreach ($species as $row) {
            PetSpecies::updateOrCreate(
                ['slug' => $row['slug']],
                $row + ['is_active' => true],
            );
        }
    }
}
