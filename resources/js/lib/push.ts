function urlBase64ToUint8Array(base64: string): Uint8Array {
    const padding = '='.repeat((4 - (base64.length % 4)) % 4);
    const normalized = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = window.atob(normalized);
    const output = new Uint8Array(raw.length);

    for (let i = 0; i < raw.length; i += 1) {
        output[i] = raw.charCodeAt(i);
    }

    return output;
}

function csrfToken(): string {
    return document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
}

export function pushSupported(): boolean {
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

export async function isPushSubscribed(): Promise<boolean> {
    if (!pushSupported()) return false;

    try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();

        return subscription !== null;
    } catch {
        return false;
    }
}

export async function subscribeToPush(publicKey: string): Promise<string | null> {
    if (!pushSupported()) {
        return 'Браузер не поддерживает push-уведомления.';
    }

    const permission = await Notification.requestPermission();

    if (permission !== 'granted') {
        return 'Разрешение на уведомления не выдано.';
    }

    try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(publicKey) as unknown as BufferSource,
        });

        const json = subscription.toJSON() as {
            endpoint?: string;
            keys?: { p256dh?: string; auth?: string };
        };

        const supportedEncodings = (globalThis.PushManager as unknown as {
            supportedContentEncodings?: string[];
        })?.supportedContentEncodings;

        const contentEncoding = supportedEncodings?.includes('aes128gcm') ? 'aes128gcm' : 'aesgcm';

        const response = await fetch('/push/subscribe', {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-CSRF-TOKEN': csrfToken(),
            },
            body: JSON.stringify({
                endpoint: json.endpoint,
                public_key: json.keys?.p256dh,
                auth_token: json.keys?.auth,
                content_encoding: contentEncoding,
            }),
        });

        return response.ok ? null : 'Не удалось сохранить подписку на сервере.';
    } catch {
        return 'Не удалось подписаться — проверьте HTTPS и разрешения браузера.';
    }
}

export async function unsubscribeFromPush(): Promise<string | null> {
    if (!pushSupported()) return null;

    try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();

        if (subscription === null) return null;

        const endpoint = subscription.endpoint;
        await subscription.unsubscribe();

        await fetch('/push/unsubscribe', {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-CSRF-TOKEN': csrfToken(),
            },
            body: JSON.stringify({ endpoint }),
        });

        return null;
    } catch {
        return 'Не удалось отключить push.';
    }
}
