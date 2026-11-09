import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import GameLayout from '../../Layouts/GameLayout';
import { formatYuan, initials } from '../../lib/utils';

interface AdminUser {
    id: number;
    name: string;
    email: string;
    role: 'user' | 'admin';
    balance: number;
    is_banned: boolean;
    avatar_url: string | null;
    active_pet: string | null;
    active_pet_type: string | null;
    pets_count: number;
}

interface PetTypeOption {
    value: string;
    label: string;
}

interface PaginatedUsers {
    data: AdminUser[];
    links: Array<{ url: string | null; label: string; active: boolean }>;
    total: number;
}

interface AdminProps {
    users: PaginatedUsers;
    petTypes: PetTypeOption[];
}

function UserRow({ user, petTypes }: { user: AdminUser; petTypes: PetTypeOption[] }) {
    const [amount, setAmount] = useState('');
    const [petType, setPetType] = useState(petTypes[0]?.value ?? 'kitten');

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
            { type: petType },
            { preserveScroll: true },
        );

    const toggleBan = () =>
        router.post(`/admin/users/${user.id}/ban`, {}, { preserveScroll: true });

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
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[10px] font-semibold text-slate-300">
                            {initials(user.name)}
                        </span>
                    )}
                    <div className="min-w-0">
                        <Link
                            href={`/profile/${user.id}`}
                            className="block truncate text-xs font-medium text-slate-100 transition hover:text-cyan-200"
                        >
                            {user.name}
                        </Link>
                        <p className="truncate font-mono text-[9.5px] text-slate-600">{user.email}</p>
                    </div>
                </div>
            </td>

            <td className="px-4 py-3">
                <span
                    className={`rounded border px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.1em] ${
                        user.role === 'admin'
                            ? 'border-violet-300/25 bg-violet-300/[0.08] text-violet-200'
                            : 'border-white/10 bg-white/[0.03] text-slate-400'
                    }`}
                >
                    {user.role}
                </span>
                {user.is_banned && (
                    <span className="ml-1 rounded border border-rose-400/30 bg-rose-400/[0.1] px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.1em] text-rose-200">
                        banned
                    </span>
                )}
            </td>

            <td className="px-4 py-3 text-right font-mono text-[11px] text-amber-200">
                {formatYuan(user.balance)}
            </td>

            <td className="px-4 py-3">
                <p className="text-[11px] text-slate-300">
                    {user.active_pet ?? '—'}
                </p>
                <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-slate-600">
                    {user.pets_count} pets
                </p>
            </td>

            <td className="px-4 py-3">
                <div className="flex items-center gap-1.5">
                    <input
                        value={amount}
                        onChange={(event) => setAmount(event.target.value)}
                        type="number"
                        placeholder="±¥"
                        aria-label={`Amount for ${user.name}`}
                        className="w-20 rounded-lg border border-white/10 bg-ink-950/70 px-2 py-1 font-mono text-[10px] text-slate-200 outline-none focus:border-cyan-300/40"
                    />
                    <button
                        type="button"
                        onClick={giveMoney}
                        className="rounded-lg border border-cyan-300/25 bg-cyan-300/[0.08] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.1em] text-cyan-200 transition hover:bg-cyan-300/[0.14]"
                    >
                        Give ¥
                    </button>
                </div>
            </td>

            <td className="px-4 py-3">
                <div className="flex items-center gap-1.5">
                    <select
                        value={petType}
                        onChange={(event) => setPetType(event.target.value)}
                        aria-label={`Pet type for ${user.name}`}
                        className="rounded-lg border border-white/10 bg-ink-950/70 px-2 py-1 font-mono text-[10px] text-slate-200 outline-none focus:border-cyan-300/40"
                    >
                        {petTypes.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                    <button
                        type="button"
                        onClick={givePet}
                        className="rounded-lg border border-cyan-300/25 bg-cyan-300/[0.08] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.1em] text-cyan-200 transition hover:bg-cyan-300/[0.14]"
                    >
                        Give pet
                    </button>
                </div>
            </td>

            <td className="px-4 py-3 text-right">
                <button
                    type="button"
                    onClick={toggleBan}
                    className={`rounded-lg border px-2 py-1 font-mono text-[9px] uppercase tracking-[0.1em] transition ${
                        user.is_banned
                            ? 'border-emerald-300/25 bg-emerald-300/[0.08] text-emerald-200 hover:bg-emerald-300/[0.14]'
                            : 'border-rose-400/25 bg-rose-400/[0.08] text-rose-200 hover:bg-rose-400/[0.14]'
                    }`}
                >
                    {user.is_banned ? 'Unban' : 'Ban'}
                </button>
            </td>
        </tr>
    );
}

export default function AdminDashboard({ users, petTypes }: AdminProps) {
    return (
        <GameLayout
            title="Admin panel"
            eyebrow="God mode"
            subtitle="Every account in the exchange: money, pets and bans."
            actions={
                <span className="rounded-full border border-violet-300/25 bg-violet-300/[0.08] px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-violet-200">
                    {users.total} accounts
                </span>
            }
        >
            <Head title="Admin panel" />

            <section className="panel overflow-hidden">
                <div className="panel-header">
                    <span className="mono-label">Users</span>
                    <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-600">
                        actions apply immediately
                    </span>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] border-collapse text-left">
                        <thead>
                            <tr className="border-b border-white/[0.06]">
                                {['User', 'Role', 'Balance', 'Pet', 'Money', 'Give pet', ''].map((header) => (
                                    <th
                                        key={header}
                                        className="px-4 py-2.5 font-mono text-[9px] font-medium uppercase tracking-[0.18em] text-slate-600"
                                    >
                                        {header}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {users.data.map((user) => (
                                <UserRow key={user.id} user={user} petTypes={petTypes} />
                            ))}
                        </tbody>
                    </table>
                </div>

                {users.links.length > 3 && (
                    <div className="flex flex-wrap gap-1 border-t border-white/[0.06] px-4 py-3">
                        {users.links.map((link, index) => (
                            <button
                                key={`${link.label}-${index}`}
                                type="button"
                                disabled={!link.url || link.active}
                                onClick={() =>
                                    link.url && router.get(link.url, {}, { preserveScroll: true })
                                }
                                className={`rounded-md border px-2 py-1 font-mono text-[10px] ${
                                    link.active
                                        ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-200'
                                        : 'border-white/10 text-slate-500 hover:text-slate-300'
                                }`}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ))}
                    </div>
                )}
            </section>
        </GameLayout>
    );
}
