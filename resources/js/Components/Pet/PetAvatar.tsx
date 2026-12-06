import { useId } from 'react';
import type { PetType } from '../../types';
import { RARITY_COLORS, RARITY_LAYERS, rarityOf } from '../../lib/rarity';
import KittenSprite from './Sprites/KittenSprite';
import CatSprite from './Sprites/CatSprite';
import MattedCatSprite from './Sprites/MattedCatSprite';
import HamsterSprite from './Sprites/HamsterSprite';
import DogSprite from './Sprites/DogSprite';
import AdmHamEgpSprite from './Sprites/AdmHamEgpSprite';

export type SkinLayerType = 'hat' | 'glasses' | 'collar' | 'shirt' | 'background';

export interface SkinLayer {
    id: number;
    name: string;
    type: 'hat' | 'glasses' | 'collar' | 'shirt';
    layer_type?: SkinLayerType | null;
    accent?: string;
    svg_content?: string | null;
}

interface PetAvatarProps {
    type: PetType;
    skin?: SkinLayer | null;
    skins?: SkinLayer[];
    /** Pixel size of the square canvas. */
    size?: number;
    className?: string;
    animated?: boolean;
    /** Drives the decorative layers: common renders none (unchanged output). */
    rarity?: string | null;
    /** Уровень питомца: визуальная стадия эволюции. */
    level?: number;
}

const SHIRT_TRANSFORMS: Record<PetType, string> = {
    kitten: 'translate(0 8) translate(100 140) scale(0.9) translate(-100 -140)',
    cat: 'translate(0 8) translate(100 140) scale(0.85) translate(-100 -140)',
    matted_cat: 'translate(0 6) translate(100 140) scale(1.02) translate(-100 -140)',
    hamster: 'translate(0 7) translate(100 140) scale(1.15) translate(-100 -140)',
    dog: 'translate(0 6) translate(100 140) scale(0.98) translate(-100 -140)',
    adm_ham_egp: 'translate(0 20) translate(100 140) scale(0.86) translate(-100 -140)',
};

const LAYER_ORDER: Record<SkinLayerType, number> = {
    background: 0,
    shirt: 1,
    collar: 2,
    glasses: 3,
    hat: 4,
};

function BaseSprite({ type }: { type: PetType }) {
    switch (type) {
        case 'kitten':
            return <KittenSprite />;
        case 'cat':
            return <CatSprite />;
        case 'matted_cat':
            return <MattedCatSprite />;
        case 'hamster':
            return <HamsterSprite />;
        case 'dog':
            return <DogSprite />;
        case 'adm_ham_egp':
            return <AdmHamEgpSprite />;
        default:
            return <KittenSprite />;
    }
}

/** Vector fallback for legacy skins that have no `svg_content` yet. */
function FallbackSkin({ layer, accent }: { layer: 'hat' | 'glasses' | 'collar' | 'shirt'; accent: string }) {
    if (layer === 'glasses') {
        return (
            <g>
                <circle cx="78" cy="84" r="16" fill="rgba(4,10,18,0.35)" stroke={accent} strokeWidth="5" />
                <circle cx="122" cy="84" r="16" fill="rgba(4,10,18,0.35)" stroke={accent} strokeWidth="5" />
                <path d="M94 84 h12" stroke={accent} strokeWidth="5" strokeLinecap="round" />
            </g>
        );
    }

    if (layer === 'shirt') {
        return (
            <path
                d="M64 112 L82 104 Q100 112 118 104 L136 112 L130 150 Q100 160 70 150 Z"
                fill={accent}
                stroke="rgba(0,0,0,0.35)"
                strokeWidth="3"
                strokeLinejoin="round"
            />
        );
    }

    if (layer === 'hat') {
        return (
            <path
                d="M58 68 L70 26 L100 48 L130 26 L142 68 Z"
                fill={accent}
                stroke="rgba(0,0,0,0.35)"
                strokeWidth="3"
                strokeLinejoin="round"
            />
        );
    }

    return (
        <path
            d="M58 148 Q100 172 142 148"
            fill="none"
            stroke={accent}
            strokeWidth="10"
            strokeLinecap="round"
        />
    );
}

/**
 * Composes the pet sprite with equipped skins.
 *
 * Layer order (bottom to top): background -> base pet -> collar -> glasses -> hat.
 */
export default function PetAvatar({
    type,
    skin = null,
    skins,
    size = 96,
    className = '',
    animated = false,
    rarity = 'common',
    level,
}: PetAvatarProps) {
    const stageScale = level === undefined
        ? 1
        : level >= 10
          ? 1.1
          : level >= 6
            ? 1.05
            : level >= 3
              ? 1
              : 0.9;
    const isMaster = (level ?? 0) >= 10;

    const tier = rarityOf(rarity);
    const tierLayers = RARITY_LAYERS[tier];
    const tierColor = RARITY_COLORS[tier];
    const glowId = `rarity-glow-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`;

    const equipped = (skins ?? (skin ? [skin] : []))
        .filter((layer) => Boolean(layer?.svg_content) || Boolean(layer?.type))
        .slice()
        .sort((a, b) => {
            const aType = (a.layer_type ?? a.type) as SkinLayerType;
            const bType = (b.layer_type ?? b.type) as SkinLayerType;

            return (LAYER_ORDER[aType] ?? 9) - (LAYER_ORDER[bType] ?? 9);
        });

    const backgroundLayers = equipped.filter(
        (layer) => (layer.layer_type ?? layer.type) === 'background',
    );
    const overlayLayers = equipped.filter(
        (layer) => (layer.layer_type ?? layer.type) !== 'background',
    );

    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 200 200"
            role="img"
            aria-label="Питомец"
            className={`${animated ? 'animate-float' : ''} ${className}`}
            style={{
                transform: `scale(${stageScale})`,
                transformOrigin: '50% 50%',
                transition: 'transform 300ms ease',
                filter: isMaster ? 'drop-shadow(0 0 12px rgba(201,169,97,0.45))' : undefined,
            }}
            data-testid="pet-svg"
        >
            {tierLayers >= 2 && (
                <defs>
                    <filter id={glowId} x="-40%" y="-40%" width="180%" height="180%">
                        <feGaussianBlur stdDeviation="7" />
                    </filter>
                </defs>
            )}

            {/* rarity layer 1 (rare+): outline */}
            {tierLayers >= 1 && (
                <g id="rarity-outline" data-rarity={tier}>
                    <circle
                        cx="100"
                        cy="100"
                        r="86"
                        fill="none"
                        stroke={tierColor}
                        strokeWidth="1.5"
                        strokeDasharray="3 7"
                        opacity="0.45"
                    />
                </g>
            )}

            {/* rarity layer 2 (epic+): blurred glow */}
            {tierLayers >= 2 && (
                <g id="rarity-glow" data-rarity={tier} filter={`url(#${glowId})`}>
                    <circle cx="100" cy="100" r="62" fill={tierColor} opacity="0.22" />
                </g>
            )}

            {backgroundLayers.map((layer) => (
                <g
                    key={`bg-${layer.id}`}
                    id="skin-background-layer"
                    dangerouslySetInnerHTML={{ __html: layer.svg_content ?? '' }}
                />
            ))}

            <BaseSprite type={type} />

            {overlayLayers.map((layer) => {
                const layerType = (layer.layer_type ?? layer.type) as SkinLayerType;

                return layer.svg_content ? (
                    <g
                        key={`skin-${layer.id}`}
                        id={`skin-${layerType}-layer`}
                        data-skin={layer.name}
                        transform={layerType === 'shirt' ? SHIRT_TRANSFORMS[type] : undefined}
                        dangerouslySetInnerHTML={{ __html: layer.svg_content }}
                    />
                ) : (
                    <g
                        key={`skin-${layer.id}`}
                        id={`skin-${layerType}-layer`}
                        transform={layerType === 'shirt' ? SHIRT_TRANSFORMS[type] : undefined}
                    >
                        <FallbackSkin
                            layer={layerType as 'hat' | 'glasses' | 'collar' | 'shirt'}
                            accent={layer.accent ?? '#22d3ee'}
                        />
                    </g>
                );
            })}

            {/* rarity layer 3 (legendary): orbiting particles, CSS keyframes only */}
            {tierLayers >= 3 && (
                <g id="rarity-particles" data-rarity={tier} fill={tierColor}>
                    {[0, 1, 2, 3, 4].map((index) => (
                        <circle
                            key={index}
                            className="rarity-particle"
                            cx={100 + Math.cos((index / 5) * Math.PI * 2) * 72}
                            cy={100 + Math.sin((index / 5) * Math.PI * 2) * 72}
                            r={index % 2 === 0 ? 3 : 2}
                            style={{ animationDelay: `${index * 0.42}s` }}
                        />
                    ))}
                </g>
            )}
        </svg>
    );
}
