<?php

/*
|--------------------------------------------------------------------------
| Skin catalogue
|--------------------------------------------------------------------------
|
| The `pet_skins` table stores the catalogue; this file is the source of
| truth used by the seeder and by the wheel when awarding a skin.
| `accent` drives the colour of the SVG overlay in the UI.
|
*/

return [
    'party_hat' => [
        'name' => 'Party Hat',
        'type' => 'hat',
        'rarity' => 'common',
        'image_path' => 'skins/party-hat.svg',
        'accent' => '#f472b6',
    ],
    'crown' => [
        'name' => 'Golden Crown',
        'type' => 'hat',
        'rarity' => 'epic',
        'image_path' => 'skins/crown.svg',
        'accent' => '#fbbf24',
    ],
    'round_glasses' => [
        'name' => 'Round Glasses',
        'type' => 'glasses',
        'rarity' => 'rare',
        'image_path' => 'skins/round-glasses.svg',
        'accent' => '#22d3ee',
    ],
    'star_glasses' => [
        'name' => 'Star Glasses',
        'type' => 'glasses',
        'rarity' => 'rare',
        'image_path' => 'skins/star-glasses.svg',
        'accent' => '#a78bfa',
    ],
    'studded_collar' => [
        'name' => 'Studded Collar',
        'type' => 'collar',
        'rarity' => 'common',
        'image_path' => 'skins/studded-collar.svg',
        'accent' => '#5eead4',
    ],
    'golden_collar' => [
        'name' => 'Golden Collar',
        'type' => 'collar',
        'rarity' => 'epic',
        'image_path' => 'skins/golden-collar.svg',
        'accent' => '#fbbf24',
    ],
];
