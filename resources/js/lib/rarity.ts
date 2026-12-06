export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

/**
 * Number of extra decorative SVG layers rendered on top of the base sprite.
 * Mirrors config/rarity.php — keep both in sync.
 */
export const RARITY_LAYERS: Record<Rarity, number> = {
    common: 0,
    rare: 1,
    epic: 2,
    legendary: 3,
};

export const RARITY_LABELS: Record<Rarity, string> = {
    common: 'обычный',
    rare: 'редкий',
    epic: 'эпический',
    legendary: 'легендарный',
};

export const RARITY_COLORS: Record<Rarity, string> = {
    common: '#a3a3a3',
    rare: '#7fa6c9',
    epic: '#b8a9c9',
    legendary: '#c9a961',
};

export const RARITY_BADGE_CLASSES: Record<Rarity, string> = {
    common: 'border-neutral-400/25 bg-neutral-400/[0.08] text-neutral-300',
    rare: 'border-[#7fa6c9]/30 bg-[#7fa6c9]/[0.10] text-[#a9c5dd]',
    epic: 'border-[#b8a9c9]/30 bg-[#b8a9c9]/[0.10] text-[#cfc3dd]',
    legendary: 'border-signal/40 bg-signal/[0.10] text-signal',
};

export function rarityOf(value?: string | null): Rarity {
    return value === 'rare' || value === 'epic' || value === 'legendary' ? value : 'common';
}
