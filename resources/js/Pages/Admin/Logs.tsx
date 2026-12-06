import { Head, Link, router } from '@inertiajs/react';
import GameLayout from '../../Layouts/GameLayout';

interface LogRow {
    id: number;
    action: string;
    description: string;
    admin: string;
    target: { type: string; id: number | null } | null;
    created_at: string | null;
}

interface PaginatedLogs {
    data: LogRow[];
    links: Array<{ url: string | null; label: string; active: boolean }>;
    current_page: number;
    last_page: number;
}

const ACTION_LABELS: Record<string, string> = {
    'order.created': 'заказ создан',
    'order.updated': 'заказ изменён',
    'order.deleted': 'заказ удалён',
    'catalog.species.created': 'питомец добавлен',
    'catalog.species.updated': 'питомец изменён',
    'catalog.species.deleted': 'питомец удалён',
    'catalog.skin.created': 'скин создан',
    'catalog.skin.updated': 'скин изменён',
    'catalog.skin.deleted': 'скин удалён',
    'catalog.prize.created': 'приз добавлен',
    'catalog.prize.updated': 'приз изменён',
    'catalog.prize.deleted': 'приз удалён',
    'user.money': 'начисление/списание',
    'user.pet': 'выдача питомца',
    'user.skin': 'выдача скина',
    'user.ban': 'бан/разбан',
};

export default function AdminLogs({ logs, sorts }: { logs: PaginatedLogs; sorts: { sort: string; dir: 'asc' | 'desc' } }) {
    const sortBy = (key: string) => {
        router.get('/admin/logs', { sort: key, dir: sorts.sort === key && sorts.dir === 'asc' ? 'desc' : 'asc' }, { preserveState: true, preserveScroll: true, replace: true });
    };

    const headerClass = 'px-4 py-3 font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600';

    const sortable = (label: string, key: string) => (
        <button
            type="button"
            onClick={() => sortBy(key)}
            className="inline-flex min-h-[24px] items-center gap-1 py-0.5 uppercase tracking-[0.12em] transition hover:text-neutral-300"
        >
            {label}
            <span className="text-[12px] text-[#c9a961]">
                {sorts.sort === key ? (sorts.dir === 'asc' ? '▲' : '▼') : '↕'}
            </span>
        </button>
    );
    return (
        <GameLayout
            title="Журнал действий"
            eyebrow="Администрирование"
            subtitle="Что делали администраторы: заказы, каталог, балансы и питомцы."
            actions={
                <div className="flex flex-wrap gap-2">
                    <a href="/admin/export/orders" className="btn-ghost px-3 py-2 text-xs">Экспорт заказов</a>
                    <a href="/admin/export/users" className="btn-ghost px-3 py-2 text-xs">Экспорт пользователей</a>
                </div>
            }
        >
            <Head title="Журнал действий" />

            <section className="panel overflow-hidden">
                {logs.data.length === 0 ? (
                    <p className="px-6 py-12 text-center text-sm text-neutral-500">
                        Пока ни одного действия. Создайте заказ или измените каталог — запись появится здесь.
                    </p>
                ) : (
                    <>
                        <p className="px-4 pt-2 text-[12px] text-neutral-600 sm:hidden">Таблица прокручивается вбок →</p>
                        <div className="overflow-x-auto">
                        <table className="w-full min-w-[760px] text-sm" aria-label="Журнал действий администраторов">
                            <thead className="bg-white/[0.02] font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">
                                <tr>
                                    <th scope="col" className={headerClass}>{sortable('Когда', 'created_at')}</th>
                                    <th scope="col" className={headerClass}>Админ</th>
                                    <th scope="col" className={headerClass}>{sortable('Действие', 'action')}</th>
                                    <th scope="col" className={headerClass}>Описание</th>
                                </tr>
                            </thead>
                            <tbody>
                                {logs.data.map((row) => (
                                    <tr key={row.id} className="border-t border-white/[0.06]">
                                        <td className="whitespace-nowrap px-4 py-3 font-sans text-[12px] text-neutral-500">
                                            {row.created_at
                                                ? new Date(row.created_at).toLocaleString('ru-RU', {
                                                      day: '2-digit',
                                                      month: '2-digit',
                                                      hour: '2-digit',
                                                      minute: '2-digit',
                                                  })
                                                : '—'}
                                        </td>
                                        <td className="px-4 py-3 text-xs text-neutral-300">{row.admin}</td>
                                        <td className="px-4 py-3">
                                            <span className="rounded-full border border-[#c9a961]/20 bg-[#c9a961]/[0.06] px-2 py-0.5 font-sans text-[12px] text-[#e0cb96]">
                                                {ACTION_LABELS[row.action] ?? row.action}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-xs text-neutral-400">
                                            {row.description}
                                            {row.target?.id && (
                                                <span className="ml-1 font-sans text-[12px] text-neutral-600">
                                                    #{row.target.type}:{row.target.id}
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    </>
                )}
            </section>

            {logs.last_page > 1 && (
                <nav className="mt-4 flex flex-wrap gap-2" aria-label="Страницы журнала">
                    {logs.links.map((link, index) =>
                        link.url === null ? (
                            <span key={index} className="rounded-md border border-white/[0.06] px-2.5 py-1.5 text-[12.5px] text-neutral-600">
                                {link.label.replace('&laquo;', '«').replace('&raquo;', '»')}
                            </span>
                        ) : (
                            <Link
                                key={index}
                                href={link.url}
                                className={`rounded-md border px-2.5 py-1.5 text-[12.5px] ${
                                    link.active
                                        ? 'border-[#c9a961]/40 bg-[#c9a961]/10 text-[#e0cb96]'
                                        : 'border-white/[0.08] text-neutral-400 hover:text-white'
                                }`}
                            >
                                {link.label.replace('&laquo;', '«').replace('&raquo;', '»')}
                            </Link>
                        ),
                    )}
                </nav>
            )}
        </GameLayout>
    );
}
