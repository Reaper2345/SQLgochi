export interface Preferences {
    sound: boolean;
    difficulty: 'normal' | 'hard';
}

const KEY = 'sqlgochi:prefs';

export const DEFAULT_PREFERENCES: Preferences = {
    sound: true,
    difficulty: 'normal',
};

export function loadPreferences(): Preferences {
    try {
        const raw = window.localStorage.getItem(KEY);

        if (!raw) {
            return { ...DEFAULT_PREFERENCES };
        }

        const parsed = JSON.parse(raw) as Partial<Preferences>;

        return {
            sound: parsed.sound !== false,
            difficulty: parsed.difficulty === 'hard' ? 'hard' : 'normal',
        };
    } catch {
        return { ...DEFAULT_PREFERENCES };
    }
}

export function savePreferences(prefs: Preferences): void {
    try {
        window.localStorage.setItem(KEY, JSON.stringify(prefs));
    } catch {
        // localStorage может быть недоступен — настройки просто не сохранятся.
    }
}

export function skillCheckSpeedFactor(prefs: Preferences): number {
    return prefs.difficulty === 'hard' ? 1.35 : 1;
}
