import { Head, router } from '@inertiajs/react';
import GameLayout from '../Layouts/GameLayout';

interface NotificationRow {
    id: number;
    type: string;
    title: string;
    message: string;
    is_read: boolean;
    created_at: string | null;
}

const ICONS: Record<string, string> = {
    auction_outbid: '⚑',
    auction_won: '🏆',
    auction_sold: '¥',
    daily_order: '★',
    competitive_order: '⚡',
    info: '•',
};

export default function Notifications({ notifications, unread }: { notifications: NotificationRow[]; unread: number }) {
    return (
        <GameLayout
            title="Уведомления"
            eyebrow="События"
            subtitle="Ставки, лоты и заказы дня — всё, что произошло в вашем аккаунте."
            actions={
                unread > 0 ? (
                    <button
                        type="button"
                        onClick={() => router.post('/notifications/read-all', {}, { preserveScroll: true })}
                        className="btn-ghost px-3 py-2 text-xs"
                    >
                        Прочитать все ({unread})
                    </button>
                ) : null
            }
        >
            <Head title="Уведомления" />

            {notifications.length === 0 ? (
                <div className="panel px-6 py-16 text-center">
                    <h2 className="text-lg font-semibold text-white">Пока тихо</h2>
                    <p className="mx-auto mt-2 max-w-md text-sm text-neutral-500">
                        Здесь появятся уведомления о ставках, проданных лотах и заказе дня.
                    </p>
                </div>
            ) : (
                <div className="space-y-2">
                    {notifications.map((row) => (
                        <article
                            key={row.id}
                            className={`panel flex items-start gap-3 p-4 ${
                                row.is_read ? 'opacity-70' : 'border-[#c9a961]/25'
                            }`}
                        >
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#c9a961]/25 bg-[#c9a961]/[0.07] text-sm text-[#e0cb96]">
                                {ICONS[row.type] ?? '•'}
                            </span>
                            <div className="min-w-0 flex-1">
                                <div className="flex items-baseline justify-between gap-3">
                                    <p className="text-sm text-white">{row.title}</p>
                                    <span className="shrink-0 font-sans text-[12px] uppercase tracking-[0.1em] text-neutral-600">
                                        {row.created_at ? new Date(row.created_at).toLocaleString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}
                                    </span>
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-neutral-400">{row.message}</p>
                            </div>
                            {!row.is_read && (
                                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#c9a961]" aria-label="непрочитано" />
                            )}
                        </article>
                    ))}
                </div>
            )}
        </GameLayout>
    );
}
