/**
 * Hamster — full body, round, tiny legs, big cheeks.
 * Canvas: 200x200. Head centre (100, 84), body 118..176.
 */
export default function HamsterSprite() {
    return (
        <g>
            <g>
                <ellipse cx="100" cy="148" rx="46" ry="38" fill="#d8b184" stroke="#a98352" strokeWidth="3" />
                <ellipse cx="100" cy="162" rx="30" ry="24" fill="#f2ddc1" />
                <ellipse cx="76" cy="176" rx="9" ry="5" fill="#c39a68" />
                <ellipse cx="124" cy="176" rx="9" ry="5" fill="#c39a68" />
                <ellipse cx="100" cy="190" rx="36" ry="5" fill="rgba(0,0,0,0.45)" />
            </g>

            <g>
                <circle cx="76" cy="58" r="13" fill="#d8b184" stroke="#a98352" strokeWidth="3" />
                <circle cx="124" cy="58" r="13" fill="#d8b184" stroke="#a98352" strokeWidth="3" />
                <circle cx="76" cy="58" r="6" fill="#f5d9b6" />
                <circle cx="124" cy="58" r="6" fill="#f5d9b6" />
                <ellipse cx="100" cy="84" rx="38" ry="35" fill="#d8b184" stroke="#a98352" strokeWidth="3" />
                <ellipse cx="76" cy="96" rx="14" ry="11" fill="#f5d9b6" />
                <ellipse cx="124" cy="96" rx="14" ry="11" fill="#f5d9b6" />
                <ellipse cx="100" cy="100" rx="15" ry="11" fill="#fbf0df" />
            </g>

            <g>
                <circle cx="88" cy="77" r="5" fill="#2f2738" />
                <circle cx="112" cy="77" r="5" fill="#2f2738" />
                <circle cx="89.6" cy="75.4" r="1.7" fill="#ffffff" />
                <circle cx="113.6" cy="75.4" r="1.7" fill="#ffffff" />
                <path d="M96 93 L104 93 L100 98 Z" fill="#c98f87" />
                <path
                    d="M100 98 q-4 6 -9 3 M100 98 q4 6 9 3"
                    stroke="#a98352"
                    strokeWidth="2.2"
                    fill="none"
                    strokeLinecap="round"
                />
                <rect x="95.5" y="100" width="4" height="7" rx="1.6" fill="#ffffff" />
                <rect x="100.5" y="100" width="4" height="7" rx="1.6" fill="#ffffff" />
            </g>
        </g>
    );
}
