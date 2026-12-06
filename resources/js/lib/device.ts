function readCookie(name: string): string | null {
    const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));

    return match ? decodeURIComponent(match[1]) : null;
}

/**
 * Стабильный идентификатор устройства. Нужен для анти-мультиаккаунт защиты:
 * сервер видит, что с одного устройства заходили разные аккаунты.
 */
export function ensureDeviceId(): string {
    try {
        const existing = localStorage.getItem('sqlgochi:device') ?? readCookie('sqlgochi_device');

        if (existing) {
            if (readCookie('sqlgochi_device') !== existing) {
                document.cookie = `sqlgochi_device=${encodeURIComponent(existing)}; path=/; max-age=31536000; samesite=lax`;
            }

            return existing;
        }

        const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto
            ? crypto.randomUUID()
            : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

        localStorage.setItem('sqlgochi:device', id);
        document.cookie = `sqlgochi_device=${encodeURIComponent(id)}; path=/; max-age=31536000; samesite=lax`;

        return id;
    } catch {
        return '';
    }
}
