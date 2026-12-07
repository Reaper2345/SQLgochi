import { router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import type { SharedProps } from '../types';

interface NotificationRow {
    id: number;
    type: string;
    title: string;
    message: string;
    is_read: boolean;
    created_at: string | null;
}

export default function NotificationsBell() {
    const page = usePage<SharedProps>();
    const unread = page.props.auth?.user?.unread_notifications ?? 0;
    const [open, setOpen] = useState(false);
    const [items, setItems] = useState<NotificationRow[]>([]);
    const [loading, setLoading] = useState(false);
    const rootRef = useRef<HTMLDivElement | null>(null);

    const load = async () => {
        setLoading(true);

        try {
            const response = await fetch('/notifications', {
                headers: { Accept: 'application/json' },
                credentials: 'same-origin',
            });
            const payload = (await response.json()) as { notifications: NotificationRow[] };
            setItems(payload.notifications ?? []);
        } catch {
            setItems([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!open) return;

        void load();

        const onOutside = (event: MouseEvent) => {
            if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
                setOpen(false);
            }
        };

        document.addEventListener('mousedown', onOutside);

        return () => document.removeEventListener('mousedown', onOutside);
    }, [open]);

    return (
        <div className="relative" ref={rootRef}>
            <button
                type="button"
                onClick={() => setOpen((value) => !value)}
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-sm text-neutral-300 transition hover:border-[#c9a961]/40 hover:text-[#e0cb96]"
                aria-label="Уведомления"
                data-testid="notifications-bell"
            >
                ✉
                {unread > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#c9a961] px-1 font-sans text-[12px] font-semibold text-ink-950">
                        {unread > 9 ? '9+' : unread}
                    </span>
                )}
            </button>

            {open && (
                <div className="absolute right-0 z-50 mt-2 w-80 rounded-xl border border-white/10 bg-ink-900 p-3 shadow-2xl">
                    <div className="flex items-center justify-between">
                        <p className="mono-label">Уведомления</p>
                        <button
                            type="button"
                            className="font-sans text-[12px] text-[#e0cb96] hover:underline"
                            onClick={() =>
                                router.post('/notifications/read-all', {}, {
                                    preserveScroll: true,
                                    onSuccess: () => void load(),
                                })
                            }
                        >
                            Прочитать все
                        </button>
                    </div>

                    <div className="mt-2 max-h-80 space-y-1 overflow-y-auto">
                        {loading && <p className="px-2 py-3 text-xs text-neutral-500">Загружаем…</p>}
                        {!loading && items.length === 0 && (
                            <p className="px-2 py-3 text-xs text-neutral-500">Пока уведомлений нет.</p>
                        )}
                        {items.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                    const target = item.type === 'competitive_order' || item.type === 'daily_order'
                                        ? '/orders'
                                        : item.type.startsWith('auction_')
                                            ? '/auction'
                                            : '/dashboard';

                                    setOpen(false);

                                    if (item.is_read) {
                                        router.visit(target);

                                        return;
                                    }

                                    router.post(
                                        `/notifications/${item.id}/read`,
                                        {},
                                        { preserveScroll: true, onSuccess: () => router.visit(target) },
                                    );
                                }}
                                className={`block w-full rounded-lg border px-3 py-2 text-left transition ${
                                    item.is_read
                                        ? 'border-transparent bg-transparent text-neutral-500'
                                        : 'border-[#c9a961]/20 bg-[#c9a961]/[0.05] text-neutral-200'
                                }`}
                            >
                                <p className="text-[13px] font-medium">{item.title}</p>
                                <p className="mt-0.5 text-[12px] leading-relaxed text-neutral-500">{item.message}</p>
                            </button>
                        ))}
                    </div>

                    <a
                        href="/notifications/all"
                        className="mt-2 block border-t border-white/[0.06] pt-2 text-center font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-500 hover:text-[#e0cb96]"
                    >
                        Все уведомления
                    </a>
                </div>
            )}
        </div>
    );
}
