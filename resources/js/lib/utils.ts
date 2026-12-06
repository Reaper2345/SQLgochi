import type { PetType } from '../types';

export function formatYuan(value: string | number): string {
    const amount = Number(value);

    return `¥${(Number.isFinite(amount) ? amount : 0).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

export function initials(name: string): string {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join('');
}

export function clampPercent(value: number): number {
    return Math.min(100, Math.max(0, value));
}

export const petVisuals: Record<
    PetType,
    { emoji: string; label: string; accent: string }
> = {
    kitten: { emoji: '🐱', label: 'Котёнок', accent: 'from-[#c9a961]/20 to-[#8a7442]/5' },
    cat: { emoji: '🐈', label: 'Кот', accent: 'from-[#c9a961]/20 to-[#6b4f2a]/5' },
    matted_cat: { emoji: '😾', label: 'Маттый кот', accent: 'from-[#b8a9c9]/20 to-[#8a7442]/5' },
    hamster: { emoji: '🐹', label: 'Хомяк', accent: 'from-[#c98f87]/20 to-amber-500/5' },
    dog: { emoji: '🐕', label: 'Пёс', accent: 'from-[#9caf8e]/20 to-teal-500/5' },
    adm_ham_egp: { emoji: '👑', label: 'AA24', accent: 'from-[#c9a961]/25 to-[#2c5d8f]/10' },
};
