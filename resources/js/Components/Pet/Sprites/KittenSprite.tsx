/**
 * Kitten — full body, sitting, oversized head and eyes.
 * Canvas: 200x200. Head centre (100, 78), body 100..178.
 */
export default function KittenSprite() {
    return (
        <g>
            <g>
                <path
                    d="M138 158 q26 -6 24 -30 q-1 -12 -12 -12 q-9 0 -9 9 q0 7 7 7"
                    fill="none"
                    stroke="#b98a5f"
                    strokeWidth="9"
                    strokeLinecap="round"
                />
            </g>

            <g>
                <path
                    d="M74 178 q-6 -46 26 -52 q32 6 26 52 q-2 8 -26 8 q-24 0 -26 -8 Z"
                    fill="#d7a877"
                    stroke="#a87b4e"
                    strokeWidth="3"
                />
                <ellipse cx="100" cy="176" rx="26" ry="8" fill="#efd7bb" />
                <ellipse cx="100" cy="188" rx="42" ry="6" fill="rgba(0,0,0,0.45)" />
            </g>

            <g>
                <path d="M70 56 L64 30 L88 46 Z" fill="#d7a877" stroke="#a87b4e" strokeWidth="3" strokeLinejoin="round" />
                <path d="M130 56 L136 30 L112 46 Z" fill="#d7a877" stroke="#a87b4e" strokeWidth="3" strokeLinejoin="round" />
                <path d="M73 53 L69 38 L83 47 Z" fill="#f0d3b4" />
                <path d="M127 53 L131 38 L117 47 Z" fill="#f0d3b4" />
                <circle cx="100" cy="78" r="36" fill="#d7a877" stroke="#a87b4e" strokeWidth="3" />
                <ellipse cx="100" cy="92" rx="20" ry="14" fill="#f6e3cd" />
            </g>

            <g>
                <circle cx="86" cy="74" r="10" fill="#ffffff" />
                <circle cx="114" cy="74" r="10" fill="#ffffff" />
                <circle cx="86" cy="76" r="6" fill="#1c1c1c" />
                <circle cx="114" cy="76" r="6" fill="#1c1c1c" />
                <circle cx="88.5" cy="73" r="2" fill="#ffffff" />
                <circle cx="116.5" cy="73" r="2" fill="#ffffff" />
                <path d="M95 89 L105 89 L100 94 Z" fill="#c98f87" />
                <path
                    d="M100 94 q-5 7 -11 3 M100 94 q5 7 11 3"
                    stroke="#a87b4e"
                    strokeWidth="2.2"
                    fill="none"
                    strokeLinecap="round"
                />
                <path
                    d="M72 84 l-14 -3 M72 90 l-14 3 M128 84 l14 -3 M128 90 l14 3"
                    stroke="#a87b4e"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    opacity="0.65"
                />
            </g>
        </g>
    );
}
