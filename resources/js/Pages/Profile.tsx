import { Head, Link, useForm, usePage } from '@inertiajs/react';
import GameLayout from '../Layouts/GameLayout';
import PetAvatar, { type SkinLayer } from '../Components/Pet/PetAvatar';
import type { PetType, SharedProps } from '../types';
import { formatYuan, initials, petVisuals } from '../lib/utils';

interface PublicProfile {
    id: number;
    name: string;
    email: string | null;
    role: 'user' | 'admin';
    avatar_url: string | null;
    bio: string | null;
    balance: number;
    joined_at: string | null;
    is_banned: boolean;
}

interface ProfilePet {
    id: number;
    name: string;
    type: PetType;
    level: number;
    experience: number;
    hunger: number;
    happiness: number;
}

interface ProfileStats {
    completed_orders: number;
    total_earned: number;
    pets: number;
    skins: number;
}

interface ActivityRow {
    type: 'order' | 'achievement' | 'wheel' | 'auction';
    title: string;
    description: string;
    amount: number | null;
    at: string | null;
}

interface ProfileProps {
    profile: PublicProfile;
    pet: ProfilePet | null;
    skins: SkinLayer[];
    stats: ProfileStats;
    activity: ActivityRow[];
    isOwner: boolean;
}

function joinedLabel(value: string | null): string {
    if (!value) {
        return '—';
    }

    return new Date(value).toLocaleDateString('ru-RU', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
}

function Avatar({ profile, size = 'lg' }: { profile: PublicProfile; size?: 'lg' | 'sm' }) {
    const dimensions = size === 'lg' ? 'h-20 w-20 text-2xl' : 'h-10 w-10 text-xs';

    if (profile.avatar_url) {
        return (
            <img
                src={profile.avatar_url}
                alt={profile.name}
                className={`${dimensions} shrink-0 rounded-2xl border border-white/15 object-cover`}
            />
        );
    }

    return (
        <span
            className={`${dimensions} flex shrink-0 items-center justify-center rounded-2xl border border-[#c9a961]/20 bg-gradient-to-br from-[#c9a961]/[0.12] to-transparent font-semibold text-cyan-100 shadow-glow`}
        >
            {initials(profile.name)}
        </span>
    );
}

export default function Profile({ profile, pet, skins, stats, activity, isOwner }: ProfileProps) {
    const { auth } = usePage<SharedProps>().props;
    const viewer = auth.user;

    const avatarForm = useForm<{ avatar: File | null }>({ avatar: null });
    const bioForm = useForm<{ bio: string }>({ bio: profile.bio ?? '' });

    const submitAvatar = (event: React.FormEvent) => {
        event.preventDefault();

        if (!avatarForm.data.avatar) {
            return;
        }

        avatarForm.post('/profile/avatar', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => avatarForm.reset('avatar'),
        });
    };

    const submitBio = (event: React.FormEvent) => {
        event.preventDefault();
        bioForm.patch('/profile/bio', { preserveScroll: true });
    };

    return (
        <GameLayout
            title={isOwner ? 'Мой профиль' : profile.name}
            eyebrow={isOwner ? 'Личное дело' : 'Публичный профиль'}
            subtitle={
                isOwner
                    ? 'Ваш профиль на бирже — аватар, био и публичная статистика.'
                    : `Public record of ${profile.name}.`
            }
            actions={
                <div className="flex items-center gap-2">
                    {viewer?.role === 'admin' && (
                        <Link href="/admin" className="btn-ghost px-3 py-2 text-xs">
                            Админ
                        </Link>
                    )}
                    {isOwner ? (
                        <Link href="/pets" className="btn-primary px-3 py-2 text-xs">
                            Мои питомцы
                        </Link>
                    ) : (
                        <Link href="/leaderboard" className="btn-ghost px-3 py-2 text-xs">
                            Рейтинг
                        </Link>
                    )}
                </div>
            }
        >
            <Head title={isOwner ? 'Мой профиль' : profile.name} />

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(300px,1fr)]">
                <section className="panel overflow-hidden">
                    <div className="panel-header">
                        <span className="mono-label">Личность</span>
                        <div className="flex items-center gap-2">
                            {profile.is_banned && (
                                <span className="rounded-full border border-[#b57d76]/30 bg-[#b57d76]/[0.1] px-2.5 py-1 font-sans text-[12px] uppercase tracking-[0.14em] text-rose-200">
                                    заблокирован
                                </span>
                            )}
                            <span
                                className={`rounded-full border px-2.5 py-1 font-sans text-[12px] uppercase tracking-[0.14em] ${
                                    profile.role === 'admin'
                                        ? 'border-[#b8a9c9]/25 bg-[#b8a9c9]/[0.08] text-[#cfc3dd]'
                                        : 'border-[#9caf8e]/15 bg-[#9caf8e]/[0.05] text-[#b3c4a6]/80'
                                }`}
                            >
                                {profile.role === 'admin' ? 'админ' : 'игрок'}
                            </span>
                        </div>
                    </div>

                    <div className="p-5 sm:p-6">
                        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                            <Avatar profile={profile} />
                            <div className="min-w-0">
                                <p className="mono-label">
                                    Architect #{String(profile.id).padStart(4, '0')}
                                </p>
                                <h2 className="mt-1.5 truncate text-2xl font-semibold tracking-tight text-white">
                                    {profile.name}
                                </h2>
                                {profile.email && (
                                    <p className="mt-1 truncate font-sans text-[12.5px] text-neutral-500">
                                        {profile.email}
                                    </p>
                                )}
                                <p className="mt-1 font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">
                                    в игре с {joinedLabel(profile.joined_at)}
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
                                <p className="mono-label">Баланс</p>
                                <p className="mt-2 font-sans text-lg text-[#e0cb96]">
                                    {formatYuan(profile.balance)}
                                </p>
                            </div>
                            <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
                                <p className="mono-label">Заказов</p>
                                <p className="mt-2 font-sans text-lg text-slate-200">
                                    {stats.completed_orders}
                                </p>
                            </div>
                            <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
                                <p className="mono-label">Заработано</p>
                                <p className="mt-2 font-sans text-lg text-[#e0cb96]">
                                    {formatYuan(stats.total_earned)}
                                </p>
                            </div>
                            <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
                                <p className="mono-label">Коллекция</p>
                                <p className="mt-2 font-sans text-sm text-neutral-300">
                                    {stats.pets} питомцев · {stats.skins} скинов
                                </p>
                            </div>
                        </div>

                        <div className="mt-5 rounded-xl border border-white/[0.07] bg-ink-950/35 p-4">
                            <p className="mono-label">О себе</p>
                            <p className="mt-2 text-sm leading-relaxed text-neutral-400">
                                {profile.bio || 'Био пока нет.'}
                            </p>
                        </div>

                        <div className="mt-5 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                            <div className="flex items-center justify-between">
                                <p className="mono-label">Активность</p>
                                <span className="font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">
                                    последние события
                                </span>
                            </div>

                            {activity.length === 0 ? (
                                <p className="mt-3 text-xs text-neutral-500">
                                    Пока тихо: сдайте заказ или прокрутите колесо.
                                </p>
                            ) : (
                                <ul className="mt-3 space-y-2">
                                    {activity.map((row, index) => (
                                        <li key={`${row.type}-${index}`} className="flex items-start gap-3">
                                            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-white/[0.03] font-sans text-[12px] text-[#e0cb96]">
                                                {row.type === 'order' ? '✓' : row.type === 'achievement' ? '★' : row.type === 'wheel' ? '◉' : '⇄'}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-[13px] text-neutral-200">{row.title}</p>
                                                <p className="font-sans text-[12px] text-neutral-600">
                                                    {row.at
                                                        ? new Date(row.at).toLocaleString('ru-RU', {
                                                              day: '2-digit',
                                                              month: '2-digit',
                                                              hour: '2-digit',
                                                              minute: '2-digit',
                                                          })
                                                        : '—'}
                                                    {' · '}
                                                    {row.description}
                                                </p>
                                            </div>
                                            {row.amount !== null && row.amount > 0 && (
                                                <span className="shrink-0 font-sans text-[12px] text-[#e0cb96]">
                                                    {formatYuan(row.amount)}
                                                </span>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>

                    {isOwner && (
                        <div className="border-t border-white/[0.06] p-5 sm:p-6">
                            <p className="mono-label">Редактировать профиль</p>

                            <div className="mt-4 grid gap-5 sm:grid-cols-2">
                                <form onSubmit={submitAvatar} className="space-y-2">
                                    <label htmlFor="avatar" className="field-label">
                                        Аватар
                                    </label>
                                    <input
                                        id="avatar"
                                        type="file"
                                        accept="image/jpeg,image/png"
                                        onChange={(event) =>
                                            avatarForm.setData('avatar', event.target.files?.[0] ?? null)
                                        }
                                        className="w-full rounded-xl border border-white/10 bg-ink-950/70 px-3 py-2 text-xs text-neutral-300 file:mr-3 file:rounded-lg file:border-0 file:bg-[#c9a961] file:px-3 file:py-1.5 file:text-[12.5px] file:font-semibold file:text-ink-950"
                                    />
                                    <p className="text-[12px] text-neutral-600">
                                        JPEG или PNG, до 2 МБ.
                                    </p>
                                    {avatarForm.errors.avatar && (
                                        <p className="field-error">{avatarForm.errors.avatar}</p>
                                    )}
                                    <button
                                        type="submit"
                                        disabled={avatarForm.processing || !avatarForm.data.avatar}
                                        className="btn-ghost w-full py-2 text-xs"
                                    >
                                        {avatarForm.processing ? 'Загружаем…' : 'Загрузить аватар'}
                                    </button>
                                    {avatarForm.progress && (
                                        <p className="font-sans text-[12px] text-neutral-500">
                                            {avatarForm.progress.percentage}%
                                        </p>
                                    )}
                                </form>

                                <form onSubmit={submitBio} className="space-y-2">
                                    <label htmlFor="bio" className="field-label">
                                        О себе
                                    </label>
                                    <textarea
                                        id="bio"
                                        value={bioForm.data.bio}
                                        onChange={(event) => bioForm.setData('bio', event.target.value)}
                                        rows={4}
                                        maxLength={500}
                                        className="field-input resize-none"
                                        placeholder="Расскажите о себе"
                                    />
                                    {bioForm.errors.bio && (
                                        <p className="field-error">{bioForm.errors.bio}</p>
                                    )}
                                    <button
                                        type="submit"
                                        disabled={bioForm.processing}
                                        className="btn-primary w-full py-2 text-xs"
                                    >
                                        {bioForm.processing ? 'Сохраняем…' : 'Сохранить био'}
                                    </button>
                                </form>
                            </div>
                        </div>
                    )}
                </section>

                <div className="space-y-5">
                    <section className="panel p-5 sm:p-6">
                        <p className="mono-label">Активный питомец</p>

                        {pet ? (
                            <div className="mt-4">
                                <div className="flex items-center justify-center py-2">
                                    <PetAvatar type={pet.type} skins={skins} size={110} />
                                </div>
                                <p className="mt-2 text-center text-sm font-semibold text-white">
                                    {pet.name}
                                </p>
                                <p className="mt-1 text-center font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-500">
                                    {petVisuals[pet.type]?.label ?? pet.type} · Lv. {pet.level}
                                </p>

                                {skins.length > 0 && (
                                    <p className="mt-2 text-center font-sans text-[12px] uppercase tracking-[0.12em] text-[#e0cb96]/80">
                                        надето: {skins.map((layer) => layer.name).join(' · ')}
                                    </p>
                                )}

                                <div className="mt-4 space-y-2">
                                    <div>
                                        <div className="mb-1 flex justify-between font-sans text-[12px] text-neutral-500">
                                            <span>сытость</span>
                                            <span>{pet.hunger} / 100</span>
                                        </div>
                                        <div className="stat-bar">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-[#c9a961] to-[#9caf8e]"
                                                style={{ width: `${pet.hunger}%` }}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <div className="mb-1 flex justify-between font-sans text-[12px] text-neutral-500">
                                            <span>настроение</span>
                                            <span>{pet.happiness} / 100</span>
                                        </div>
                                        <div className="stat-bar">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-[#c9a961] to-[#8a7442]"
                                                style={{ width: `${pet.happiness}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <p className="mt-3 text-xs text-neutral-500">Нет активного питомца.</p>
                        )}
                    </section>

                    {isOwner && (
                        <section className="panel p-5 sm:p-6">
                            <p className="mono-label">Быстрые ссылки</p>
                            <div className="mt-3 grid gap-2">
                                <Link href="/pets" className="btn-ghost w-full justify-between py-2 text-xs">
                                    Мои питомцы <span className="text-neutral-600">→</span>
                                </Link>
                                <Link href="/auction" className="btn-ghost w-full justify-between py-2 text-xs">
                                    Аукцион <span className="text-neutral-600">→</span>
                                </Link>
                                <Link href="/shop" className="btn-ghost w-full justify-between py-2 text-xs">
                                    Зоомагазин <span className="text-neutral-600">→</span>
                                </Link>
                            </div>
                        </section>
                    )}
                </div>
            </div>
        </GameLayout>
    );
}
