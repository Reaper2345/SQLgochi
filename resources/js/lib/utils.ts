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
    kitten: { emoji: '🐱', label: 'Kitten', accent: 'from-cyan-300/20 to-sky-500/5' },
    cat: { emoji: '🐈', label: 'Cat', accent: 'from-amber-300/20 to-orange-500/5' },
    matted_cat: { emoji: '🐈‍⬛', label: 'Matted Cat', accent: 'from-violet-300/20 to-fuchsia-500/5' },
    hamster: { emoji: '🐹', label: 'Hamster', accent: 'from-rose-300/20 to-amber-500/5' },
    dog: { emoji: '🐕', label: 'Dog', accent: 'from-emerald-300/20 to-teal-500/5' },
};
