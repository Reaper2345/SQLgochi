/**
 * Cat — full body, tall and sleek, upright tail.
 * Canvas: 200x200. Head centre (100, 72), body 100..180.
 */
export default function CatSprite() {
    return (
        <g>
            <g>
                <path
                    d="M140 170 q34 -4 30 -44 q-2 -14 -13 -13 q-10 1 -8 11 q2 8 9 6"
                    fill="none"
                    stroke="#5b616b"
                    strokeWidth="8"
                    strokeLinecap="round"
                />
            </g>

            <g>
                <path
                    d="M78 182 q-4 -54 22 -60 q26 6 22 60 q-1 6 -22 6 q-21 0 -22 -6 Z"
                    fill="#8f959f"
                    stroke="#5b616b"
                    strokeWidth="3"
                />
                <path d="M84 182 q2 -22 16 -22 q14 0 16 22 Z" fill="#d6dae0" />
                <ellipse cx="100" cy="190" rx="40" ry="5" fill="rgba(0,0,0,0.45)" />
            </g>

            <g>
                <path d="M70 48 L62 18 L88 38 Z" fill="#8f959f" stroke="#5b616b" strokeWidth="3" strokeLinejoin="round" />
                <path d="M130 48 L138 18 L112 38 Z" fill="#8f959f" stroke="#5b616b" strokeWidth="3" strokeLinejoin="round" />
                <path d="M73 45 L68 30 L84 40 Z" fill="#d6dae0" />
                <path d="M127 45 L132 30 L116 40 Z" fill="#d6dae0" />
                <ellipse cx="100" cy="72" rx="35" ry="33" fill="#8f959f" stroke="#5b616b" strokeWidth="3" />
                <ellipse cx="100" cy="88" rx="18" ry="12" fill="#dfe4ea" />
            </g>

            <g>
                <ellipse cx="87" cy="70" rx="10" ry="7" fill="#ffffff" />
                <ellipse cx="113" cy="70" rx="10" ry="7" fill="#ffffff" />
                <ellipse cx="87" cy="70" rx="3" ry="6.5" fill="#1c1c1c" />
                <ellipse cx="113" cy="70" rx="3" ry="6.5" fill="#1c1c1c" />
                <path d="M95 86 L105 86 L100 91 Z" fill="#c98f87" />
                <path
                    d="M100 91 q-4 6 -9 2 M100 91 q4 6 9 2"
                    stroke="#5b616b"
                    strokeWidth="2.2"
                    fill="none"
                    strokeLinecap="round"
                />
                <path
                    d="M70 80 l-15 -3 M70 87 l-15 3 M130 80 l15 -3 M130 87 l15 3"
                    stroke="#5b616b"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    opacity="0.6"
                />
            </g>
        </g>
    );
}
