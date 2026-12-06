/**
 * Matted Cat — full body, hunched, scruffy silhouette, grumpy.
 * Canvas: 200x200. Head centre (100, 76), body 104..178.
 */
export default function MattedCatSprite() {
    return (
        <g>
            <g>
                <path
                    d="M138 172 q30 4 30 -34 q0 -16 -12 -16 q-10 0 -9 10 q1 8 9 8"
                    fill="none"
                    stroke="#574a63"
                    strokeWidth="10"
                    strokeLinecap="round"
                />
            </g>

            <g>
                <path
                    d="M72 182 q-10 -20 -2 -34 q-8 -10 2 -18 q-6 -12 6 -14 q0 -12 12 -12 q6 -10 20 -10 q14 0 20 10 q12 0 12 12 q12 2 6 14 q10 8 2 18 q8 14 -2 34 q-8 10 -22 10 h-32 q-14 0 -22 -10 Z"
                    fill="#8b7a99"
                    stroke="#574a63"
                    strokeWidth="3"
                    strokeLinejoin="round"
                />
                <ellipse cx="100" cy="190" rx="44" ry="5" fill="rgba(0,0,0,0.45)" />
            </g>

            <g>
                <path d="M68 52 L60 22 L86 42 Z" fill="#8b7a99" stroke="#574a63" strokeWidth="3" strokeLinejoin="round" />
                <path d="M132 52 L140 22 L114 42 Z" fill="#8b7a99" stroke="#574a63" strokeWidth="3" strokeLinejoin="round" />
                <path
                    d="M70 50 q-8 10 0 16 q-8 6 -2 14 q-6 10 6 12 q0 10 10 10 q2 9 12 7 q8 8 20 2 q12 4 18 -6 q12 0 12 -10 q10 -2 6 -12 q8 -8 0 -14 q6 -8 -2 -14 q2 -10 -8 -10 q-4 -10 -16 -8 q-8 -8 -20 -2 q-12 -4 -18 6 q-12 0 -10 12 Z"
                    fill="#8b7a99"
                    stroke="#574a63"
                    strokeWidth="3"
                    strokeLinejoin="round"
                />
                <ellipse cx="100" cy="92" rx="17" ry="11" fill="#b7a8c2" />
            </g>

            <g>
                <path d="M78 70 q9 -5 17 0" stroke="#2f2738" strokeWidth="2.6" fill="none" strokeLinecap="round" />
                <path d="M105 70 q9 -5 17 0" stroke="#2f2738" strokeWidth="2.6" fill="none" strokeLinecap="round" />
                <circle cx="87" cy="77" r="3.6" fill="#2f2738" />
                <circle cx="113" cy="77" r="3.6" fill="#2f2738" />
                <path d="M95 89 L105 89 L100 94 Z" fill="#c98f87" />
                <path
                    d="M100 94 q-4 6 -9 4 M100 94 q4 6 9 4"
                    stroke="#574a63"
                    strokeWidth="2.2"
                    fill="none"
                    strokeLinecap="round"
                />
                <path
                    d="M84 58 q8 5 16 2 M116 58 q-8 5 -16 2"
                    stroke="#574a63"
                    strokeWidth="2.2"
                    fill="none"
                    strokeLinecap="round"
                    opacity="0.7"
                />
            </g>
        </g>
    );
}
