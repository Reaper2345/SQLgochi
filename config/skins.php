<?php

/*
|--------------------------------------------------------------------------
| Skin catalogue — barbershop edition
|--------------------------------------------------------------------------
|
| Every skin draws itself into the pet canvas (viewBox 0 0 200 200) where the
| pet's head is centred at (100, 78) with r=36, the eyes at y≈74 and the neck
| at y≈112.
|
|   `svg`        inner markup, injected as a <g id="skin-{layer}-layer">
|   `layer_type` decides the stacking order:
|                 background -> base pet -> collar -> glasses -> hat
|
*/

return [
    'party_hat' => [
        'name' => 'Шляпа хакера',
        'type' => 'hat',
        'layer_type' => 'hat',
        'rarity' => 'common',
        'image_path' => 'skins/party-hat.svg',
        'accent' => '#c9a961',
        'svg' => <<<'SVG'
<path d="M62 54 Q64 22 100 20 Q136 22 138 54 Z" fill="#1c1c1c" stroke="#0a0a0a" stroke-width="3" stroke-linejoin="round"/>
<rect x="54" y="48" width="92" height="14" rx="7" fill="#141414" stroke="#0a0a0a" stroke-width="3"/>
<rect x="62" y="44" width="76" height="6" rx="3" fill="#c9a961"/>
<circle cx="100" cy="18" r="5" fill="#c9a961"/>
<path d="M70 26 l6 -8 M130 26 l-6 -8" stroke="#2a2a2a" stroke-width="8" stroke-linecap="round"/>
SVG,
    ],
    'crown' => [
        'name' => 'Золотая корона',
        'type' => 'hat',
        'layer_type' => 'hat',
        'rarity' => 'legendary',
        'image_path' => 'skins/crown.svg',
        'accent' => '#d9b971',
        'svg' => <<<'SVG'
<path d="M64 54 L70 24 L86 42 L100 18 L114 42 L130 24 L136 54 Z" fill="#c9a961" stroke="#8a7442" stroke-width="3" stroke-linejoin="round"/>
<rect x="62" y="52" width="76" height="10" rx="5" fill="#d9b971" stroke="#8a7442" stroke-width="2"/>
<circle cx="70" cy="22" r="4.5" fill="#f5e6c0" stroke="#8a7442" stroke-width="1.5"/>
<circle cx="100" cy="16" r="4.5" fill="#f5e6c0" stroke="#8a7442" stroke-width="1.5"/>
<circle cx="130" cy="22" r="4.5" fill="#f5e6c0" stroke="#8a7442" stroke-width="1.5"/>
SVG,
    ],
    'round_glasses' => [
        'name' => 'Очки программиста',
        'type' => 'glasses',
        'layer_type' => 'glasses',
        'rarity' => 'rare',
        'image_path' => 'skins/round-glasses.svg',
        'accent' => '#c9a961',
        'svg' => <<<'SVG'
<circle cx="86" cy="74" r="13" fill="rgba(201,169,97,0.12)" stroke="#c9a961" stroke-width="4"/>
<circle cx="114" cy="74" r="13" fill="rgba(201,169,97,0.12)" stroke="#c9a961" stroke-width="4"/>
<path d="M99 74 h2" stroke="#c9a961" stroke-width="4" stroke-linecap="round"/>
<path d="M73 70 L62 66" stroke="#c9a961" stroke-width="3" stroke-linecap="round"/>
<path d="M127 70 L138 66" stroke="#c9a961" stroke-width="3" stroke-linecap="round"/>
<path d="M80 68 l4 -3" stroke="rgba(255,255,255,0.55)" stroke-width="2" stroke-linecap="round"/>
SVG,
    ],
    'star_glasses' => [
        'name' => 'Звёздные очки',
        'type' => 'glasses',
        'layer_type' => 'glasses',
        'rarity' => 'rare',
        'image_path' => 'skins/star-glasses.svg',
        'accent' => '#b8a9c9',
        'svg' => <<<'SVG'
<path d="M86 60 l4 9 10 1 -7 7 2 10 -9 -5 -9 5 2 -10 -7 -7 10 -1z" fill="rgba(184,169,201,0.25)" stroke="#b8a9c9" stroke-width="3"/>
<path d="M114 60 l4 9 10 1 -7 7 2 10 -9 -5 -9 5 2 -10 -7 -7 10 -1z" fill="rgba(184,169,201,0.25)" stroke="#b8a9c9" stroke-width="3"/>
<path d="M99 74 h2" stroke="#b8a9c9" stroke-width="3" stroke-linecap="round"/>
SVG,
    ],
    'studded_collar' => [
        'name' => 'Кожаный ошейник',
        'type' => 'collar',
        'layer_type' => 'collar',
        'rarity' => 'common',
        'image_path' => 'skins/studded-collar.svg',
        'accent' => '#8a7442',
        'svg' => <<<'SVG'
<path d="M76 112 Q100 128 124 112" fill="none" stroke="#3a2c1a" stroke-width="13" stroke-linecap="round"/>
<path d="M76 112 Q100 128 124 112" fill="none" stroke="#6b4f2a" stroke-width="7" stroke-linecap="round"/>
<circle cx="100" cy="126" r="5.5" fill="#c9a961" stroke="#141414" stroke-width="1.5"/>
<path d="M86 120 l-3 7 6 -1z" fill="#c9a961"/>
<path d="M114 120 l3 7 -6 -1z" fill="#c9a961"/>
SVG,
    ],
    'golden_collar' => [
        'name' => 'Золотой ошейник',
        'type' => 'collar',
        'layer_type' => 'collar',
        'rarity' => 'epic',
        'image_path' => 'skins/golden-collar.svg',
        'accent' => '#d9b971',
        'svg' => <<<'SVG'
<path d="M76 112 Q100 128 124 112" fill="none" stroke="#8a7442" stroke-width="14" stroke-linecap="round"/>
<path d="M76 112 Q100 128 124 112" fill="none" stroke="#c9a961" stroke-width="8" stroke-linecap="round"/>
<circle cx="100" cy="127" r="8" fill="#d9b971" stroke="#8a7442" stroke-width="2"/>
<path d="M100 122 l2.4 4.8 5 .8 -3.6 3.4 0.8 5 -4.6 -2.4 -4.6 2.4 0.8 -5 -3.6 -3.4 5 -0.8z" fill="#6b4f2a"/>
SVG,
    ],
    'neon_backdrop' => [
        'name' => 'Витрина барбершопа',
        'type' => 'collar',
        'layer_type' => 'background',
        'rarity' => 'common',
        'image_path' => 'skins/neon-backdrop.svg',
        'accent' => '#c9a961',
        'svg' => <<<'SVG'
<defs>
  <radialGradient id="barber-bg-grad" cx="50%" cy="38%" r="72%">
    <stop offset="0%" stop-color="#c9a961" stop-opacity="0.18"/>
    <stop offset="60%" stop-color="#141414" stop-opacity="0.35"/>
    <stop offset="100%" stop-color="#0a0a0a" stop-opacity="0"/>
  </radialGradient>
</defs>
<circle cx="100" cy="92" r="94" fill="url(#barber-bg-grad)"/>
<circle cx="100" cy="92" r="86" fill="none" stroke="rgba(201,169,97,0.35)" stroke-width="1.5" stroke-dasharray="5 9"/>
SVG,
    ],
];
