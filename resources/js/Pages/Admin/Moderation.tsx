import { Head, Link, router } from '@inertiajs/react';
import GameLayout from '../../Layouts/GameLayout';
import { formatYuan } from '../../lib/utils';

interface ModerationUser {
    id: number;
    name: string;
    email: string;
    is_banned: boolean;
    registered_at: string | null;
    linked_accounts: number[];
    devices: Array<{ device_id: string; ip: string | null; user_agent: string | null; last_seen_at: string | null }>;
}

interface Trade {
    id: number;
    name: string;
    item_type: string;
    rarity: string;
    price: number;
    reference: number;
    flags: string[];
    pair_count: number;
    occurred_at: string | null;
    seller: ModerationUser | null;
    buyer: ModerationUser | null;
}

const FLAGS: Record<string, string> = {
    linked_device: 'общее устройство',
    above_market: 'выше рынка',
    near_cap: 'у потолка цены',
    repeat_pair: 'повторная пара',
};

const RARITY: Record<string, string> = {
    common: 'обычный',
    rare: 'редкий',
    epic: 'эпический',
    legendary: 'легендарный',
};

function formatDate(value: string | null): string {
    return value
        ? new Date(value).toLocaleString('ru-RU', {
              day: '2-digit',
              month: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
          })
        : '—';
}

function UserCell({ user }: { user: ModerationUser | null }) {
    if (user === null) {
        return <span className="text-neutral-600">—</span>;
    }

    const ban = () => {
        const reason = window.prompt(`Причина блокировки «${user.name}»:`);

        if (reason === null || reason.trim() === '') return;

        router.post(`/admin/users/${user.id}/ban`, { reason: reason.trim() }, { preserveScroll: true });
    };

    const unban = () => router.post(`/admin/users/${user.id}/ban`, {}, { preserveScroll: true });

    return (
        <div className="min-w-0">
            <div className="flex items-center gap-1.5">
                <Link href={`/admin?q=${encodeURIComponent(user.email)}`} className="truncate text-[12.5px] text-neutral-200 hover:text-[#e0cb96]">
                    {user.name}
                </Link>
                {user.is_banned && (
                    <span className="rounded border border-[#b57d76]/30 bg-[#b57d76]/[0.1] px-1 py-0.5 font-sans text-[12px] uppercase text-rose-200">
                        бан
                    </span>
                )}
            </div>
            <p className="truncate font-sans text-[12px] text-neutral-600">{user.email}</p>
            <p className="mt-0.5 font-sans text-[12px] text-neutral-600">
                {user.devices.length > 0
                    ? user.devices.map((d) => d.ip ?? 'IP?').join(', ')
                    : 'устройств нет'}
            </p>
            {user.devices.length > 0 && (
                <p className="truncate font-sans text-[12px] text-neutral-700">
                    {user.devices[0].device_id.slice(0, 12)}… · с {formatDate(user.devices[0].last_seen_at)}
                </p>
            )}
            {user.linked_accounts.length > 0 && (
                <p className="font-sans text-[12px] text-[#e0cb96]/70">
                    связано аккаунтов: {user.linked_accounts.length}
                </p>
            )}
            <button
                type="button"
                onClick={user.is_banned ? unban : ban}
                className="mt-1 rounded border border-white/10 px-1.5 py-0.5 font-sans text-[12px] uppercase tracking-[0.08em] text-neutral-400 transition hover:text-white"
            >
                {user.is_banned ? 'разбанить' : 'забанить'}
            </button>
        </div>
    );
}

export default function AdminModeration({ trades, showAll }: { trades: Trade[]; showAll: boolean }) {
    return (
        <GameLayout
            title="Модерация сделок"
            eyebrow="Администрирование"
            subtitle="Подозрительные сделки: связанные устройства, цены выше рынка, повторяющиеся пары. Сделки проходят, но остаются на контроле."
            actions={
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => router.get('/admin/moderation', showAll ? {} : { all: 1 }, { preserveScroll: true })}
                        className="btn-ghost px-3 py-2 text-xs"
                    >
                        {showAll ? 'Только подозрительные' : 'Показать все сделки'}
                    </button>
                    <Link href="/admin" className="btn-ghost px-3 py-2 text-xs">
                        К пользователям
                    </Link>
                </div>
            }
        >
            <Head title="Модерация сделок" />

            <section className="panel overflow-hidden">
                <div className="panel-header">
                    <span className="mono-label">Сделки</span>
                    <span className="font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">
                        {trades.length} записей
                    </span>
                </div>

                {trades.length === 0 ? (
                    <p className="px-6 py-12 text-center text-sm text-neutral-500">
                        Подозрительных сделок нет. Чисто.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table aria-label="Подозрительные сделки" className="w-full min-w-[1000px] text-left">
                            <thead className="bg-white/[0.02] font-sans text-[12px] uppercase tracking-[0.1em] text-neutral-600">
                                <tr>
                                    <th scope="col" className="px-4 py-3">Лот</th>
                                    <th scope="col" className="px-4 py-3">Цена</th>
                                    <th scope="col" className="px-4 py-3">Продавец</th>
                                    <th scope="col" className="px-4 py-3">Покупатель</th>
                                    <th scope="col" className="px-4 py-3">Флаги</th>
                                </tr>
                            </thead>
                            <tbody>
                                {trades.map((trade) => (
                                    <tr key={trade.id} className="border-t border-white/[0.06] align-top">
                                        <td className="px-4 py-3">
                                            <p className="text-xs text-white">{trade.name}</p>
                                            <p className="font-sans text-[12px] uppercase tracking-[0.08em] text-neutral-600">
                                                {trade.item_type === 'pet' ? 'питомец' : 'скин'} · {RARITY[trade.rarity] ?? trade.rarity} · {formatDate(trade.occurred_at)}
                                            </p>
                                        </td>
                                        <td className="px-4 py-3">
                                            <p className="font-sans text-xs text-[#e0cb96]">{formatYuan(trade.price)}</p>
                                            <p className="font-sans text-[12px] text-neutral-600">рынок: {formatYuan(trade.reference)}</p>
                                        </td>
                                        <td className="px-4 py-3"><UserCell user={trade.seller} /></td>
                                        <td className="px-4 py-3"><UserCell user={trade.buyer} /></td>
                                        <td className="px-4 py-3">
                                            {trade.flags.length === 0 ? (
                                                <span className="font-sans text-[12px] text-neutral-600">—</span>
                                            ) : (
                                                <div className="flex flex-wrap gap-1">
                                                    {trade.flags.map((flag) => (
                                                        <span
                                                            key={flag}
                                                            className="rounded-full border border-[#c98f87]/25 bg-[#c98f87]/[0.08] px-2 py-0.5 font-sans text-[12px] text-[#e0a8a2]"
                                                        >
                                                            {FLAGS[flag] ?? flag}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                            {trade.pair_count > 1 && (
                                                <p className="mt-1 font-sans text-[12px] text-neutral-600">
                                                    сделок пары: {trade.pair_count}
                                                </p>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </GameLayout>
    );
}
