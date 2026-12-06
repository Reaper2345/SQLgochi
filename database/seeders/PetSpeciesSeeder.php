<?php

namespace Database\Seeders;

use App\Models\PetSpecies;
use Illuminate\Database\Seeder;

class PetSpeciesSeeder extends Seeder
{
    public function run(): void
    {
        $species = [
            [
                'slug' => 'indexionok',
                'name' => 'Индексёнок',
                'rarity' => 'common',
                'description' => 'Маленький индекс, который любит, когда SELECT идёт по нему, а не мимо.',
                'sprite_type' => 'kitten',
            ],
            [
                'slug' => 'cursor',
                'name' => 'Курсор',
                'rarity' => 'common',
                'description' => 'Бегает по строкам результата и никогда не теряет позицию.',
                'sprite_type' => 'hamster',
            ],
            [
                'slug' => 'trigger',
                'name' => 'Триггер',
                'rarity' => 'rare',
                'description' => 'Срабатывает до того, как вы допишете UPDATE, и всегда — вовремя.',
                'sprite_type' => 'cat',
            ],
            [
                'slug' => 'deduplikator',
                'name' => 'Дедупликатор',
                'rarity' => 'rare',
                'description' => 'Схлопывает дубликаты в DISTINCT и не оставляет шерсти на джойнах.',
                'sprite_type' => 'matted_cat',
            ],
            [
                'slug' => 'shardik',
                'name' => 'Шардик',
                'rarity' => 'epic',
                'description' => 'Разносит данные по шардам и собирает их обратно без потерь.',
                'sprite_type' => 'dog',
            ],
            [
                'slug' => 'master-key',
                'name' => 'Мастер-Ключ',
                'rarity' => 'legendary',
                'description' => 'Открывает любой первичный ключ и помнит все внешние связи наизусть.',
                'sprite_type' => 'matted_cat',
            ],
        ];

        foreach ($species as $index => $row) {
            PetSpecies::updateOrCreate(
                ['slug' => $row['slug']],
                $row + ['sort_order' => $index, 'is_active' => true],
            );
        }
    }
}
