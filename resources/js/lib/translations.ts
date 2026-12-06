/**
 * Reusable Russian UI vocabulary.
 *
 * Technical vocabulary (SQL keywords, table/column names, pet types from the
 * database) intentionally stays in English.
 */

export const nav = {
    dashboard: 'Дашборд',
    orders: 'Заказы',
    macros: 'Макросы',
    shop: 'Магазин',
    wheel: 'Колесо',
    auction: 'Аукцион',
    leaderboard: 'Рейтинг',
    profile: 'Профиль',
    pets: 'Питомцы',
    admin: 'Админка',
    logout: 'Выйти',
} as const;

export const common = {
    balance: 'Баланс',
    level: 'Ур.',
    experience: 'Опыт',
    save: 'Сохранить',
    saving: 'Сохраняем…',
    cancel: 'Отмена',
    back: 'Назад',
    buy: 'Купить',
    run: 'Запустить',
    delete: 'Удалить',
    close: 'Закрыть',
    empty: 'Пусто',
    loading: 'Загрузка…',
    rarity: 'Редкость',
    rarityCommon: 'обычный',
    rarityRare: 'редкий',
    rarityEpic: 'эпический',
    active: 'активен',
    idle: 'отдыхает',
    banned: 'забанен',
} as const;

export const pet = {
    hunger: 'Сытость',
    happiness: 'Настроение',
    feed: 'Покормить',
    play: 'Поиграть',
    wash: 'Помыть',
    activeCompanion: 'Активный питомец',
    roster: 'Мои питомцы',
    wardrobe: 'Гардероб',
    equip: 'Надеть',
    unequip: 'Снять',
    noPet: 'Нет активного питомца',
    petTypes: {
        kitten: 'Котёнок',
        cat: 'Кот',
        matted_cat: 'Маттый кот',
        hamster: 'Хомяк',
        dog: 'Пёс',
    },
} as const;

export const status = {
    pending: 'ожидает',
    in_progress: 'в работе',
    ready_for_queries: 'готов к сдаче',
    completed: 'сдан',
    failed: 'провален',
} as const;

export const moods = {
    thriving: 'Процветает',
    content: 'Доволен',
    hungry: 'Голоден',
    restless: 'Беспокоен',
    starving: 'Голодает',
    unassigned: 'Нет питомца',
} as const;

export function rarityLabel(rarity: string): string {
    if (rarity === 'epic') {
        return common.rarityEpic;
    }

    if (rarity === 'rare') {
        return common.rarityRare;
    }

    return common.rarityCommon;
}

const itemTypeLabels: Record<string, string> = {
    pet: 'питомец',
    skin: 'скин',
    hat: 'шляпа',
    glasses: 'очки',
    collar: 'ошейник',
    background: 'фон',
};

/**
 * Turns backend subtitles like "collar · epic" or "pet · Lv. 3" into Russian
 * without changing the API contract.
 */
export function localizeSubtitle(value: string): string {
    return value
        .split(' ')
        .map((part) => {
            const token = part.trim().toLowerCase();

            if (token in itemTypeLabels) {
                return itemTypeLabels[token];
            }

            if (token === 'common' || token === 'rare' || token === 'epic') {
                return rarityLabel(token);
            }

            return part;
        })
        .join(' ');
}

export function itemTypeLabel(type: string): string {
    return itemTypeLabels[type] ?? type;
}

export function statusLabel(value: string): string {
    return status[value as keyof typeof status] ?? value;
}

export function petTypeLabel(type: string): string {
    return pet.petTypes[type as keyof typeof pet.petTypes] ?? type;
}

/** Formats a date as "9 ноября 2026 г." */
export function formatDate(value: string | null): string {
    if (!value) {
        return '—';
    }

    return new Date(value).toLocaleDateString('ru-RU', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
}
