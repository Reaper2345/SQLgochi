import { memo } from 'react';

/**
 * ADM_HamEgp — хомяк-фараон, сидящий на резном золотом троне.
 * Референс: Egipt_Hamster.jpg. Canvas 200x200, но композиция намеренно
 * заполняет его целиком — трон выходит почти к краям.
 */
function AdmHamEgpSprite() {
    return (
        <g>
            <defs>
                <linearGradient id="egp-gold" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f0d27a" />
                    <stop offset="45%" stopColor="#d4af37" />
                    <stop offset="100%" stopColor="#8a6a1f" />
                </linearGradient>
                <linearGradient id="egp-throne" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#5a4223" />
                    <stop offset="100%" stopColor="#241a10" />
                </linearGradient>
            </defs>

            {/* sand + step */}
            <ellipse cx="100" cy="192" rx="78" ry="7" fill="#c9a961" opacity="0.18" />
            <rect x="38" y="182" width="124" height="9" rx="4" fill="#5a4223" stroke="#c9a961" strokeWidth="1.4" />

            {/* throne back */}
            <g>
                <path d="M44 172 L44 52 Q44 30 66 30 L134 30 Q156 30 156 52 L156 172 Z" fill="url(#egp-throne)" stroke="#c9a961" strokeWidth="2.4" />
                <path d="M50 168 L50 56 Q50 38 68 38 L132 38 Q150 38 150 56 L150 168" fill="none" stroke="#8a6a1f" strokeWidth="1.4" />
                <rect x="56" y="52" width="88" height="112" rx="8" fill="#2b1e12" stroke="#8a6a1f" strokeWidth="1.2" />

                {/* winged sun */}
                <circle cx="100" cy="56" r="7" fill="url(#egp-gold)" stroke="#8a6a1f" strokeWidth="1.2" />
                <path d="M93 56 Q76 50 62 58 Q76 60 92 60 Z" fill="#c9a961" opacity="0.9" />
                <path d="M107 56 Q124 50 138 58 Q124 60 108 60 Z" fill="#c9a961" opacity="0.9" />
                <path d="M100 48 v-5 M100 64 v5" stroke="#c9a961" strokeWidth="1.6" strokeLinecap="round" />

                {/* carved columns */}
                <path d="M60 74 v92 M140 74 v92" stroke="#8a6a1f" strokeWidth="2" />
                <path d="M56 78 h8 M56 92 h8 M56 106 h8 M56 120 h8 M136 78 h8 M136 92 h8 M136 106 h8 M136 120 h8" stroke="#c9a961" strokeWidth="1.4" opacity="0.75" />
                <path d="M56 134 q8 -4 8 4 q0 6 -8 4 Z M136 134 q8 -4 8 4 q0 6 -8 4 Z" fill="#c9a961" opacity="0.7" />

                {/* lotus capitals */}
                <path d="M44 64 q-8 -10 0 -18 q8 8 0 18 M156 64 q8 -10 0 -18 q-8 8 0 18" fill="#c9a961" stroke="#8a6a1f" strokeWidth="1.2" />

                {/* seat */}
                <rect x="50" y="160" width="100" height="14" rx="3" fill="url(#egp-gold)" stroke="#8a6a1f" strokeWidth="1.4" />
                <path d="M60 166 h80 M64 160 v6 M76 160 v6 M88 160 v6 M100 160 v6 M112 160 v6 M124 160 v6 M136 160 v6" stroke="#5a4223" strokeWidth="1.6" opacity="0.8" />

                {/* armrests + lion heads */}
                <path d="M36 148 q0 -12 14 -12 h8 v22 h-8 q-14 0 -14 -10 Z" fill="url(#egp-gold)" stroke="#8a6a1f" strokeWidth="1.4" />
                <path d="M164 148 q0 -12 -14 -12 h-8 v22 h8 q14 0 14 -10 Z" fill="url(#egp-gold)" stroke="#8a6a1f" strokeWidth="1.4" />
                <circle cx="45" cy="142" r="6" fill="#c9a961" stroke="#8a6a1f" strokeWidth="1.2" />
                <circle cx="155" cy="142" r="6" fill="#c9a961" stroke="#8a6a1f" strokeWidth="1.2" />
            </g>

            {/* hamster body, seated */}
            <g>
                <ellipse cx="100" cy="156" rx="42" ry="31" fill="#e0b07a" stroke="#b98a5f" strokeWidth="2.6" />
                <ellipse cx="100" cy="160" rx="25" ry="24" fill="#f7e6cf" />
                <ellipse cx="80" cy="175" rx="13" ry="7" fill="#e6c29a" stroke="#b98a5f" strokeWidth="1" />
                <ellipse cx="120" cy="175" rx="13" ry="7" fill="#e6c29a" stroke="#b98a5f" strokeWidth="1" />
                <path d="M84 177 l-2 4 M92 178 l0 4 M108 178 l0 4 M116 177 l2 4" stroke="#b98a5f" strokeWidth="1.2" strokeLinecap="round" />
                {/* paws on belly */}
                <ellipse cx="82" cy="148" rx="9" ry="7" fill="#f2ddc1" stroke="#b98a5f" strokeWidth="1.2" />
                <ellipse cx="118" cy="148" rx="9" ry="7" fill="#f2ddc1" stroke="#b98a5f" strokeWidth="1.2" />
                <path d="M78 148 h-3 M86 148 h3 M114 148 h-3 M122 148 h3" stroke="#b98a5f" strokeWidth="1" strokeLinecap="round" />
            </g>

            {/* crook & flail */}
            <g>
                <path d="M64 128 q-6 -14 6 -18 q8 -3 9 6" fill="none" stroke="#c9a961" strokeWidth="3" strokeLinecap="round" />
                <path d="M136 128 q6 -14 -6 -18 q-8 -3 -9 6" fill="none" stroke="#c9a961" strokeWidth="3" strokeLinecap="round" />
                <path d="M136 110 v22 M132 114 h8 M132 120 h8 M132 126 h8" stroke="#2c5d8f" strokeWidth="2" strokeLinecap="round" />
            </g>

            {/* nemes */}
            <g>
                <path d="M64 92 Q56 44 100 36 Q144 44 136 92 L134 124 L116 110 L112 68 L88 68 L84 110 L66 124 Z" fill="url(#egp-gold)" stroke="#8a6a1f" strokeWidth="2.2" strokeLinejoin="round" />
                <path d="M64 76 L50 126 Q62 136 76 124 L82 92 Z" fill="url(#egp-gold)" stroke="#8a6a1f" strokeWidth="1.8" strokeLinejoin="round" />
                <path d="M136 76 L150 126 Q138 136 124 124 L118 92 Z" fill="url(#egp-gold)" stroke="#8a6a1f" strokeWidth="1.8" strokeLinejoin="round" />

                <path d="M68 84 Q66 54 100 46 Q134 54 132 84" fill="none" stroke="#2c5d8f" strokeWidth="4.2" />
                <path d="M72 94 Q78 60 100 54 Q122 60 128 94" fill="none" stroke="#2c5d8f" strokeWidth="3.2" />
                <path d="M76 104 Q84 68 100 64 Q116 68 124 104" fill="none" stroke="#7fb3d9" strokeWidth="1.8" opacity="0.85" />
                <path d="M58 88 L70 94 M58 102 L70 108 M142 88 L130 94 M142 102 L130 108" stroke="#2c5d8f" strokeWidth="2.6" opacity="0.85" />
                <path d="M58 118 L74 110 M142 118 L126 110" stroke="#8a6a1f" strokeWidth="1.8" />

                {/* uraeus */}
                <path d="M100 38 Q105 24 115 29 Q107 35 109 48 Z" fill="#f0d27a" stroke="#8a6a1f" strokeWidth="1.4" />
                <circle cx="103" cy="44" r="2.6" fill="#2c5d8f" />
            </g>

            {/* head */}
            <g>
                <ellipse cx="70" cy="74" rx="12" ry="11" fill="#e0b07a" stroke="#b98a5f" strokeWidth="2.4" />
                <ellipse cx="130" cy="74" rx="12" ry="11" fill="#e0b07a" stroke="#b98a5f" strokeWidth="2.4" />
                <circle cx="100" cy="86" r="31" fill="#e8c194" stroke="#b98a5f" strokeWidth="2.6" />
                <ellipse cx="83" cy="94" rx="14" ry="11" fill="#f5d9b6" />
                <ellipse cx="117" cy="94" rx="14" ry="11" fill="#f5d9b6" />
                <ellipse cx="100" cy="100" rx="12" ry="9" fill="#fbf0df" />
            </g>

            {/* face */}
            <g>
                <circle cx="88" cy="84" r="6.4" fill="#2f2738" />
                <circle cx="112" cy="84" r="6.4" fill="#2f2738" />
                <circle cx="90.2" cy="82" r="2.1" fill="#ffffff" />
                <circle cx="114.2" cy="82" r="2.1" fill="#ffffff" />
                <path d="M82 82 q-8 -3 -12 1 M118 82 q8 -3 12 1" stroke="#2c5d8f" strokeWidth="2" fill="none" strokeLinecap="round" />
                <ellipse cx="100" cy="98" rx="6.5" ry="4.8" fill="#c98f87" />
                <path d="M100 103 q-4 6 -9 3 M100 103 q4 6 9 3" stroke="#a87b4e" strokeWidth="2" fill="none" strokeLinecap="round" />
                <path d="M72 90 l-13 -4 M72 96 l-13 4 M128 90 l13 -4 M128 96 l13 4" stroke="#a87b4e" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
            </g>

            {/* broad collar */}
            <g>
                <path d="M68 116 Q100 144 132 116 L128 102 Q100 124 72 102 Z" fill="#2c5d8f" stroke="#c9a961" strokeWidth="2.2" />
                <path d="M74 108 Q100 130 126 108" fill="none" stroke="#c9a961" strokeWidth="2" />
                <path d="M78 112 Q100 132 122 112" fill="none" stroke="#9c3b3b" strokeWidth="1.6" />
                <path d="M74 117 l-5 13 M126 117 l5 13" stroke="#c9a961" strokeWidth="2" />
                <circle cx="100" cy="122" r="2.2" fill="#f0d27a" />
                <circle cx="88" cy="120" r="1.8" fill="#f0d27a" />
                <circle cx="112" cy="120" r="1.8" fill="#f0d27a" />
            </g>
        </g>
    );
}

export default memo(AdmHamEgpSprite);
