<?php

namespace Database\Seeders;

use App\Models\PetSkin;
use Illuminate\Database\Seeder;

class XIVSkinSeeder extends Seeder
{
    public function run(): void
    {
        $file = public_path('skins/xiv_egor.jpg');

        if (! is_file($file)) {
            return;
        }

        $base64 = base64_encode((string) file_get_contents($file));

        $svg = <<<SVG
<defs>
  <clipPath id="xiv-tee-clip">
    <path d="M76 100 L58 109 L44 128 L59 141 L68 130 L64 176 Q100 186 136 176 L132 130 L141 141 L156 128 L142 109 L124 100 Q100 116 76 100 Z"/>
  </clipPath>
</defs>
<g clip-path="url(#xiv-tee-clip)">
  <rect x="38" y="88" width="124" height="104" fill="#0b0b0b"/>
  <image href="data:image/jpeg;base64,{$base64}" x="60" y="98" width="80" height="80" preserveAspectRatio="xMidYMid meet"/>
</g>
<path d="M76 100 L58 109 L44 128 L59 141 L68 130 L64 176 Q100 186 136 176 L132 130 L141 141 L156 128 L142 109 L124 100 Q100 116 76 100 Z" fill="none" stroke="#c9a961" stroke-width="2.2" stroke-linejoin="round"/>
<path d="M84 101 Q100 112 116 101" fill="none" stroke="#c9a961" stroke-width="2" stroke-linecap="round"/>
<path d="M74 168 Q100 176 126 168" fill="none" stroke="#c9a961" stroke-width="1.4" opacity="0.55"/>
<path d="M64 130 L59 141 M136 130 L141 141" stroke="#c9a961" stroke-width="1.4" opacity="0.55"/>
SVG;

        PetSkin::updateOrCreate(
            ['name' => 'XIV_Egor'],
            [
                'type' => 'shirt',
                'layer_type' => 'shirt',
                'rarity' => 'legendary',
                'is_admin_only' => true,
                'image_path' => 'skins/xiv_egor.jpg',
                'svg_content' => $svg,
            ],
        );
    }
}
