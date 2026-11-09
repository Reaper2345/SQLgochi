import type { PetType } from '../../types';
import { petVisuals } from '../../lib/utils';

export interface EquippedSkin {
    id: number;
    name: string;
    type: 'hat' | 'glasses' | 'collar';
    accent: string;
}

interface PetAvatarProps {
    type: PetType;
    skin?: EquippedSkin | null;
    className?: string;
    emojiClassName?: string;
}

function HatOverlay({ accent, name }: { accent: string; name: string }) {
    const isCrown = /crown/i.test(name);

    if (isCrown) {
        return (
            <svg viewBox="0 0 100 60" className="absolute left-1/2 top-[2%] w-[56%] -translate-x-1/2">
                <path
                    d="M8 52 L14 16 L32 34 L50 8 L68 34 L86 16 L92 52 Z"
                    fill={accent}
                    stroke="rgba(0,0,0,0.35)"
                    strokeWidth="3"
                    strokeLinejoin="round"
                />
                <circle cx="14" cy="14" r="5" fill="#fde68a" />
                <circle cx="50" cy="6" r="5" fill="#fde68a" />
                <circle cx="86" cy="14" r="5" fill="#fde68a" />
            </svg>
        );
    }

    return (
        <svg viewBox="0 0 100 80" className="absolute left-1/2 top-[-2%] w-[52%] -translate-x-1/2">
            <path d="M50 4 L74 66 L26 66 Z" fill={accent} stroke="rgba(0,0,0,0.3)" strokeWidth="3" />
            <path d="M38 40 L62 40" stroke="rgba(255,255,255,0.55)" strokeWidth="5" />
            <path d="M33 54 L67 54" stroke="rgba(255,255,255,0.55)" strokeWidth="5" />
            <circle cx="50" cy="6" r="7" fill="#fef3c7" />
        </svg>
    );
}

function GlassesOverlay({ accent }: { accent: string }) {
    return (
        <svg viewBox="0 0 120 46" className="absolute left-1/2 top-[38%] w-[66%] -translate-x-1/2">
            <circle cx="34" cy="23" r="17" fill="rgba(4,10,18,0.45)" stroke={accent} strokeWidth="5" />
            <circle cx="86" cy="23" r="17" fill="rgba(4,10,18,0.45)" stroke={accent} strokeWidth="5" />
            <path d="M51 23 L69 23" stroke={accent} strokeWidth="5" strokeLinecap="round" />
            <path d="M17 19 L2 13" stroke={accent} strokeWidth="4" strokeLinecap="round" />
            <path d="M103 19 L118 13" stroke={accent} strokeWidth="4" strokeLinecap="round" />
        </svg>
    );
}

function CollarOverlay({ accent }: { accent: string }) {
    return (
        <svg viewBox="0 0 120 40" className="absolute bottom-[13%] left-1/2 w-[62%] -translate-x-1/2">
            <path
                d="M12 12 Q60 40 108 12"
                fill="none"
                stroke={accent}
                strokeWidth="9"
                strokeLinecap="round"
            />
            <circle cx="60" cy="33" r="7" fill="#fde68a" stroke="rgba(0,0,0,0.35)" strokeWidth="2" />
        </svg>
    );
}

export default function PetAvatar({
    type,
    skin = null,
    className = '',
    emojiClassName = 'text-[86px]',
}: PetAvatarProps) {
    const visual = petVisuals[type];

    return (
        <div className={`relative inline-flex items-center justify-center ${className}`}>
            <span className={`relative leading-none ${emojiClassName}`}>{visual?.emoji ?? '🥚'}</span>

            {skin?.type === 'hat' && <HatOverlay accent={skin.accent} name={skin.name} />}
            {skin?.type === 'glasses' && <GlassesOverlay accent={skin.accent} />}
            {skin?.type === 'collar' && <CollarOverlay accent={skin.accent} />}
        </div>
    );
}
