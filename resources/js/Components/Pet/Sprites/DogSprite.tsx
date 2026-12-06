/**
 * Dog — full body, standing on four legs, floppy ears, happy face.
 * Canvas: 200x200. Head centre (100, 74), body 104..172.
 */
export default function DogSprite() {
    return (
        <g>
            <g>
                <path
                    d="M142 132 q26 -10 20 -34"
                    fill="none"
                    stroke="#a97244"
                    strokeWidth="11"
                    strokeLinecap="round"
                />
            </g>

            <g>
                <path
                    d="M70 168 q-8 -50 30 -50 q38 0 30 50 q-2 8 -30 8 q-28 0 -30 -8 Z"
                    fill="#c08a58"
                    stroke="#8d6035"
                    strokeWidth="3"
                />
                <rect x="76" y="164" width="12" height="20" rx="5" fill="#a97244" />
                <rect x="112" y="164" width="12" height="20" rx="5" fill="#a97244" />
                <ellipse cx="100" cy="190" rx="44" ry="5" fill="rgba(0,0,0,0.45)" />
            </g>

            <g>
                <path
                    d="M72 58 q-18 -4 -20 20 q-2 22 13 24 q11 2 15 -14 Z"
                    fill="#a97244"
                    stroke="#8d6035"
                    strokeWidth="3"
                    strokeLinejoin="round"
                />
                <path
                    d="M128 58 q18 -4 20 20 q2 22 -13 24 q-11 2 -15 -14 Z"
                    fill="#a97244"
                    stroke="#8d6035"
                    strokeWidth="3"
                    strokeLinejoin="round"
                />
                <circle cx="100" cy="74" r="36" fill="#c08a58" stroke="#8d6035" strokeWidth="3" />
                <ellipse cx="100" cy="92" rx="20" ry="14" fill="#f0d3b4" />
            </g>

            <g>
                <ellipse cx="86" cy="70" rx="9" ry="10" fill="#ffffff" />
                <ellipse cx="114" cy="70" rx="9" ry="10" fill="#ffffff" />
                <circle cx="87" cy="71" r="5" fill="#2f2738" />
                <circle cx="113" cy="71" r="5" fill="#2f2738" />
                <circle cx="89" cy="69" r="1.8" fill="#ffffff" />
                <circle cx="115" cy="69" r="1.8" fill="#ffffff" />
                <ellipse cx="100" cy="86" rx="11" ry="8" fill="#3f2d1a" />
                <path
                    d="M100 94 q-8 0 -9 7 q5 5 9 2 q4 3 9 -2 q-1 -7 -9 -7 Z"
                    fill="#c98f87"
                />
                <path
                    d="M72 84 l-13 -4 M72 92 l-13 2 M128 84 l13 -4 M128 92 l13 2"
                    stroke="#8d6035"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    opacity="0.6"
                />
            </g>
        </g>
    );
}
