import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import GameLayout from '../../Layouts/GameLayout';
import NumericInput from '../../Components/NumericInput';
import { formatYuan, initials } from '../../lib/utils';

interface BanLog {
    description: string;
    admin: string;
    created_at: string | null;
}

interface AdminUser {
    id: number;
    name: string;
    email: string;
    role: 'user' | 'admin';
    balance: number;
    is_banned: boolean;
    ban_reason: string | null;
    avatar_url: string | null;
    active_pet: string | null;
    active_pet_type: string | null;
    pets_count: number;
    completed_orders_count: number;
    registered_at: string | null;
    ban_logs: BanLog[];
}

interface PetTypeOption {
    value: string;
    label: string;
}

interface PetSpeciesOption {
    id: number;
    name: string;
    sprite_type: string;
    rarity: string;
    is_admin_only: boolean;
}

interface SkinOption {
    id: number;
    name: string;
    rarity: string;
    type: string;
}

interface PaginatedUsers {
    data: AdminUser[];
    links: Array<{ url: string | null; label: string; active: boolean }>;
    total: number;
}

interface AdminProps {
    users: PaginatedUsers;
    petTypes: PetTypeOption[];
    species: PetSpeciesOption[];
    filters: { q: string };
    sorts: { sort: string; dir: 'asc' | 'desc' };
    skins: SkinOption[];
}

function decodePaginationLabel(label: string): string {
    return label
        .replace(/&laquo;/g, '«')
        .replace(/&raquo;/g, '»')
        .replace(/&amp;/g, '&');
}

function UserRow({
    user,
    petTypes,
    species,
    onOpen,
}: {
    user: AdminUser;
    petTypes: PetTypeOption[];
    species: PetSpeciesOption[];
    onOpen: () => void;
}) {
    const [amount, setAmount] = useState('');
    const [petType, setPetType] = useState(petTypes[0]?.value ?? 'kitten');
    const [speciesId, setSpeciesId] = useState(String(species[0]?.id ?? ''));

    const giveMoney = () => {
        if (!amount) {
            return;
        }

        router.post(
            `/admin/users/${user.id}/money`,
            { amount },
            { preserveScroll: true, onSuccess: () => setAmount('') },
        );
    };

    const givePet = () =>
        router.post(
            `/admin/users/${user.id}/pet`,
            speciesId !== '' ? { species_id: Number(speciesId) } : { type: petType },
            { preserveScroll: true },
        );

    return (
        <tr className="border-b border-white/[0.05] align-top last:border-0">
            <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                    {user.avatar_url ? (
                        <img
                            src={user.avatar_url}
                            alt={user.name}
                            className="h-8 w-8 shrink-0 rounded-lg border border-white/15 object-cover"
                        />
                    ) : (
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[12px] font-semibold text-neutral-300">
                            {initials(user.name)}
                        </span>
                    )}
                    <div className="min-w-0">
                        <button
                            type="button"
                            onClick={onOpen}
                            data-testid="admin-user-open"
                            className="block min-h-[28px] max-w-[180px] truncate py-1 text-left text-xs font-medium text-slate-100 transition hover:text-[#e0cb96]"
                        >
                            {user.name}
                        </button>
                        <p className="truncate font-sans text-[12px] text-neutral-600">{user.email}</p>
                    </div>
                </div>
            </td>

            <td className="px-4 py-3">
                <span
                    className={`rounded border px-1.5 py-0.5 font-sans text-[12px] uppercase tracking-[0.1em] ${
                        user.role === 'admin'
                            ? 'border-[#b8a9c9]/25 bg-[#b8a9c9]/[0.08] text-[#cfc3dd]'
                            : 'border-white/10 bg-white/[0.03] text-neutral-400'
                    }`}
                >
                    {user.role}
                </span>
                {user.is_banned && (
                    <span className="ml-1 rounded border border-[#b57d76]/30 bg-[#b57d76]/[0.1] px-1.5 py-0.5 font-sans text-[12px] uppercase tracking-[0.1em] text-rose-200">
                        забанен
                    </span>
                )}
            </td>

            <td className="px-4 py-3 text-right font-sans text-[12.5px] text-[#e0cb96]">
                {formatYuan(user.balance)}
            </td>

            <td className="px-4 py-3">
                <p className="text-[12.5px] text-neutral-300">{user.active_pet ?? '—'}</p>
                <p className="font-sans text-[12px] uppercase tracking-[0.1em] text-neutral-600">
                    {user.pets_count} питомцев
                </p>
            </td>

            <td className="px-4 py-3">
                <div className="flex items-center gap-1.5">
                    <NumericInput
                        value={amount}
                        onValueChange={setAmount}
                        allowNegative
                        allowDecimal
                        placeholder="±¥"
                        aria-label={`Сумма для ${user.name}`}
                        className="min-h-[34px] w-20 rounded-lg border border-white/10 bg-ink-950/70 px-2 py-1.5 font-sans text-[12px] text-slate-200 outline-none focus:border-[#c9a961]/40"
                    />
                    <button
                        type="button"
                        onClick={giveMoney}
                        className="min-h-[34px] whitespace-nowrap rounded-lg border border-[#c9a961]/25 bg-[#c9a961]/[0.08] px-2 py-1.5 font-sans text-[12px] uppercase tracking-[0.1em] text-[#e0cb96] transition hover:bg-[#c9a961]/[0.14]"
                    >
                        Начислить ¥
                    </button>
                </div>
            </td>

            <td className="px-4 py-3">
                <div className="flex items-center gap-1.5">
                    {species.length > 0 ? (
                        <select
                            value={speciesId}
                            onChange={(event) => setSpeciesId(event.target.value)}
                            aria-label={`Модель питомца для ${user.name}`}
                            className="min-h-[34px] max-w-[190px] rounded-lg border border-white/10 bg-ink-950/70 px-2 py-1.5 font-sans text-[12px] text-slate-200 outline-none focus:border-[#c9a961]/40"
                        >
                            {species.map((option) => (
                                <option key={option.id} value={option.id}>
                                    {option.name} · {option.rarity}{option.is_admin_only ? ' · admin' : ''}
                                </option>
                            ))}
                        </select>
                    ) : (
                        <select
                            value={petType}
                            onChange={(event) => setPetType(event.target.value)}
                            aria-label={`Тип питомца для ${user.name}`}
                            className="min-h-[34px] rounded-lg border border-white/10 bg-ink-950/70 px-2 py-1.5 font-sans text-[12px] text-slate-200 outline-none focus:border-[#c9a961]/40"
                        >
                            {petTypes.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    )}
                    <button
                        type="button"
                        onClick={givePet}
                        className="whitespace-nowrap rounded-lg border border-[#c9a961]/25 bg-[#c9a961]/[0.08] px-2 py-1 font-sans text-[12px] uppercase tracking-[0.1em] text-[#e0cb96] transition hover:bg-[#c9a961]/[0.14]"
                    >
                        Выдать
                    </button>
                </div>
            </td>

            <td className="px-4 py-3 text-right">
                <button
                    type="button"
                    onClick={onOpen}
                    data-testid="admin-ban-open"
                    className={`rounded-lg border px-2 py-1 font-sans text-[12px] uppercase tracking-[0.1em] transition ${
                        user.is_banned
                            ? 'border-[#b57d76]/30 bg-[#b57d76]/[0.12] text-rose-200 hover:bg-[#b57d76]/[0.18]'
                            : 'border-[#b57d76]/25 bg-[#b57d76]/[0.08] text-rose-200 hover:bg-[#b57d76]/[0.14]'
                    }`}
                >
                    {user.is_banned ? 'Забанен' : 'Забанить'}
                </button>
            </td>
        </tr>
    );
}

function UserModal({
    user,
    skins,
    onClose,
}: {
    user: AdminUser;
    skins: SkinOption[];
    onClose: () => void;
}) {
    const [reason, setReason] = useState('');
    const [busy, setBusy] = useState(false);
    const [skinId, setSkinId] = useState(String(skins[0]?.id ?? ''));

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();

                return;
            }

            if (event.key !== 'Tab') return;

            const modal = document.querySelector<HTMLElement>('[data-testid="admin-user-modal"]');
            const nodes = modal
                ? [...modal.querySelectorAll<HTMLElement>('button, a, input, textarea')].filter(
                      (element) => !element.hasAttribute('disabled'),
                  )
                : [];

            if (nodes.length === 0) return;

            const first = nodes[0];
            const last = nodes[nodes.length - 1];

            if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            } else if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            }
        };

        document.addEventListener('keydown', onKey);

        return () => document.removeEventListener('keydown', onKey);
    }, [onClose]);

    const ban = () => {
        if (reason.trim() === '') return;

        setBusy(true);
        router.post(
            `/admin/users/${user.id}/ban`,
            { reason: reason.trim() },
            { preserveScroll: true, onSuccess: onClose, onFinish: () => setBusy(false) },
        );
    };

    const giveSkin = () => {
        if (skinId === '') return;

        setBusy(true);
        router.post(
            `/admin/users/${user.id}/skin`,
            { skin_id: Number(skinId) },
            { preserveScroll: true, onSuccess: onClose, onFinish: () => setBusy(false) },
        );
    };

    const unban = () => {
        setBusy(true);
        router.post(
            `/admin/users/${user.id}/ban`,
            {},
            { preserveScroll: true, onSuccess: onClose, onFinish: () => setBusy(false) },
        );
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 sm:items-center"
            role="dialog"
            aria-modal="true"
            aria-label={`Профиль ${user.name}`}
            data-testid="admin-user-modal"
        >
            <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#141414] p-5 shadow-2xl">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                        {user.avatar_url ? (
                            <img src={user.avatar_url} alt={user.name} className="h-11 w-11 rounded-xl border border-white/15 object-cover" />
                        ) : (
                            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-xs font-semibold text-neutral-300">
                                {initials(user.name)}
                            </span>
                        )}
                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-white">{user.name}</p>
                            <p className="truncate text-[12.5px] text-neutral-500">{user.email}</p>
                            <div className="mt-1 flex items-center gap-1.5">
                                <span className="rounded border border-white/10 bg-white/[0.03] px-1.5 py-0.5 font-sans text-[12px] uppercase tracking-[0.1em] text-neutral-400">
                                    {user.role}
                                </span>
                                {user.is_banned && (
                                    <span className="rounded border border-[#b57d76]/30 bg-[#b57d76]/[0.1] px-1.5 py-0.5 font-sans text-[12px] uppercase tracking-[0.1em] text-rose-200">
                                        забанен
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Закрыть"
                        className="rounded-lg border border-white/10 px-2 py-1 text-xs text-neutral-400 hover:text-white"
                    >
                        ×
                    </button>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2">
                        <p className="font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">баланс</p>
                        <p className="mt-1 text-xs text-[#e0cb96]">{formatYuan(user.balance)}</p>
                    </div>
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2">
                        <p className="font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">питомцев</p>
                        <p className="mt-1 text-xs text-neutral-200">{user.pets_count}</p>
                    </div>
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2">
                        <p className="font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">заказов сдано</p>
                        <p className="mt-1 text-xs text-neutral-200">{user.completed_orders_count}</p>
                    </div>
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2">
                        <p className="font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">в игре с</p>
                        <p className="mt-1 text-xs text-neutral-200">
                            {user.registered_at
                                ? new Date(user.registered_at).toLocaleDateString('ru-RU')
                                : '—'}
                        </p>
                    </div>
                </div>

                <div className="mt-4 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                    <label htmlFor="admin-skin" className="font-sans text-[12px] uppercase tracking-[0.14em] text-neutral-600">
                        выдать скин
                    </label>
                    <div className="mt-2 flex items-center gap-2">
                        <select
                            id="admin-skin"
                            value={skinId}
                            onChange={(event) => setSkinId(event.target.value)}
                            className="min-h-[36px] min-w-0 flex-1 rounded-lg border border-white/10 bg-ink-950/70 px-2 py-1.5 text-xs text-slate-200 outline-none focus:border-[#c9a961]/40"
                        >
                            {skins.map((skin) => (
                                <option key={skin.id} value={skin.id}>
                                    {skin.name} · {skin.rarity}
                                </option>
                            ))}
                        </select>
                        <button
                            type="button"
                            onClick={giveSkin}
                            disabled={busy || skinId === ''}
                            data-testid="admin-give-skin"
                            className="min-h-[36px] shrink-0 rounded-lg border border-[#c9a961]/25 bg-[#c9a961]/[0.08] px-3 py-1.5 font-sans text-[12px] uppercase tracking-[0.08em] text-[#e0cb96] transition hover:bg-[#c9a961]/[0.14] disabled:opacity-40"
                        >
                            Выдать
                        </button>
                    </div>
                </div>

                {user.is_banned ? (
                    <div className="mt-4 rounded-xl border border-[#b57d76]/25 bg-[#b57d76]/[0.06] p-4">
                        <p className="font-sans text-[12px] uppercase tracking-[0.12em] text-rose-200">
                            причина блокировки
                        </p>
                        <p className="mt-1 text-sm text-white">
                            {user.ban_reason && user.ban_reason.trim() !== ''
                                ? user.ban_reason
                                : 'Причина не указана.'}
                        </p>

                        {user.ban_logs.length > 0 && (
                            <div className="mt-3 border-t border-white/[0.08] pt-3">
                                <p className="font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">
                                    история банов
                                </p>
                                <ul className="mt-2 space-y-2">
                                    {user.ban_logs.map((log, index) => (
                                        <li key={index} className="text-[12.5px] leading-relaxed text-neutral-400">
                                            <span className="text-neutral-300">{log.admin}</span>
                                            {' · '}
                                            {log.created_at
                                                ? new Date(log.created_at).toLocaleString('ru-RU', {
                                                      day: '2-digit',
                                                      month: '2-digit',
                                                      hour: '2-digit',
                                                      minute: '2-digit',
                                                  })
                                                : '—'}
                                            <span className="block text-neutral-500">{log.description}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={unban}
                            disabled={busy}
                            data-testid="admin-unban"
                            className="btn-primary mt-4 w-full px-4 py-2 text-xs disabled:opacity-50"
                        >
                            {busy ? 'Снимаем…' : 'Разбанить'}
                        </button>
                    </div>
                ) : (
                    <div className="mt-4 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                        <label htmlFor="ban-reason" className="font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">
                            причина блокировки (увидит игрок)
                        </label>
                        <textarea
                            id="ban-reason"
                            value={reason}
                            onChange={(event) => setReason(event.target.value)}
                            rows={3}
                            placeholder="Например: мультиаккаунт и перекачка средств через аукцион"
                            className="field-input mt-2 w-full resize-none text-sm"
                        />
                        <button
                            type="button"
                            onClick={ban}
                            disabled={busy || reason.trim() === ''}
                            data-testid="admin-confirm-ban"
                            className="mt-3 w-full rounded-lg border border-[#b57d76]/30 bg-[#b57d76]/[0.12] px-4 py-2 font-sans text-[12.5px] uppercase tracking-[0.1em] text-rose-100 transition hover:bg-[#b57d76]/[0.2] disabled:opacity-40"
                        >
                            {busy ? 'Блокируем…' : 'Заблокировать аккаунт'}
                        </button>
                    </div>
                )}

                <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
                    <Link href={`/profile/${user.id}`} className="font-sans text-[12px] text-neutral-500 hover:text-[#e0cb96]">
                        Публичный профиль →
                    </Link>
                    <button type="button" onClick={onClose} className="btn-ghost px-3 py-1.5 text-[12.5px]">
                        Закрыть
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function AdminDashboard({ users, petTypes, species, filters, sorts, skins }: AdminProps) {
    const [selected, setSelected] = useState<AdminUser | null>(null);
    const [search, setSearch] = useState(filters.q ?? '');

    const sortBy = (key: string) => {
        const params: Record<string, string> = { sort: key, dir: sorts.sort === key && sorts.dir === 'asc' ? 'desc' : 'asc' };

        if (filters.q !== '') params.q = filters.q;

        router.get('/admin', params, { preserveState: true, preserveScroll: true, replace: true });
    };

    const headerClass = 'px-4 py-2.5 font-sans text-[12px] font-medium uppercase tracking-[0.16em] text-neutral-600';

    const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        router.get('/admin', search.trim() === '' ? {} : { q: search.trim() }, { preserveState: true, preserveScroll: true, replace: true });
    };

    return (
        <GameLayout
            title="Админ-панель"
            eyebrow="Режим бога"
            subtitle="Все аккаунты биржи: деньги, питомцы и баны."
            actions={
                <span className="rounded-full border border-[#b8a9c9]/25 bg-[#b8a9c9]/[0.08] px-3 py-1.5 font-sans text-[12px] uppercase tracking-[0.12em] text-[#cfc3dd]">
                    {users.total} аккаунтов
                </span>
            }
        >
            <Head title="Админ-панель" />

            <form onSubmit={submitSearch} className="mb-4 flex flex-wrap items-center gap-2">
                <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Поиск по имени или email"
                    aria-label="Поиск пользователя"
                    className="field-input max-w-md"
                />
                <button type="submit" className="btn-ghost px-4 py-2 text-xs">Найти</button>
                {filters.q !== '' && (
                    <button
                        type="button"
                        onClick={() => {
                            setSearch('');
                            router.get('/admin', {}, { preserveState: true, preserveScroll: true, replace: true });
                        }}
                        className="rounded px-2 py-1.5 font-sans text-[12px] uppercase tracking-[0.1em] text-neutral-500 hover:text-neutral-300"
                    >
                        сбросить
                    </button>
                )}
                <span className="font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">
                    найдено: {users.total}
                </span>
            </form>

            <section className="panel overflow-hidden">
                <div className="panel-header">
                    <span className="mono-label">Пользователи</span>
                    <span className="font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">
                        действия применяются сразу
                    </span>
                </div>

                <p className="px-4 pt-2 text-[12px] text-neutral-600 sm:hidden">Таблица прокручивается вбок →</p>
                <div className="overflow-x-auto">
                    <table aria-label="Пользователи" className="w-full min-w-[900px] border-collapse text-left">
                        <thead>
                            <tr className="border-b border-white/[0.06]">
                                {[
                                    { label: 'Пользователь', key: 'name' },
                                    { label: 'Роль', key: 'role' },
                                    { label: 'Баланс', key: 'balance' },
                                    { label: 'Сейчас' },
                                    { label: 'Деньги' },
                                    { label: 'Питомец' },
                                    { label: 'Бан' },
                                ].map((header) => (
                                    <th key={header.label} scope="col" className={headerClass}>
                                        {header.key ? (
                                            <button
                                                type="button"
                                                onClick={() => sortBy(header.key as string)}
                                                className="inline-flex items-center gap-1 uppercase tracking-[0.16em] transition hover:text-neutral-300"
                                            >
                                                {header.label}
                                                <span className="text-[12px] text-[#c9a961]">
                                                    {sorts.sort === header.key ? (sorts.dir === 'asc' ? '▲' : '▼') : '↕'}
                                                </span>
                                            </button>
                                        ) : (
                                            header.label
                                        )}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {users.data.map((user) => (
                                <UserRow
                                    key={user.id}
                                    user={user}
                                    petTypes={petTypes}
                                    species={species}
                                    onOpen={() => setSelected(user)}
                                />
                            ))}
                        </tbody>
                    </table>
                </div>

                {users.data.length === 0 && (
                    <p className="px-6 py-12 text-center text-sm text-neutral-500">
                        Никого не нашли{filters.q ? ` по запросу «${filters.q}»` : ''}.
                    </p>
                )}

                {users.links.length > 3 && (
                    <div className="flex flex-wrap gap-1 border-t border-white/[0.06] px-4 py-3">
                        {users.links.map((link, index) => (
                            <button
                                key={`${link.label}-${index}`}
                                type="button"
                                disabled={!link.url || link.active}
                                onClick={() => link.url && router.get(link.url, {}, { preserveScroll: true })}
                                className={`rounded-md border px-2 py-1 font-sans text-[12px] ${
                                    link.active
                                        ? 'border-[#c9a961]/40 bg-[#c9a961]/10 text-[#e0cb96]'
                                        : 'border-white/10 text-neutral-500 hover:text-neutral-300'
                                }`}
                            >
                                {decodePaginationLabel(link.label)}
                            </button>
                        ))}
                    </div>
                )}
            </section>

            {selected && <UserModal user={selected} skins={skins} onClose={() => setSelected(null)} />}
        </GameLayout>
    );
}
