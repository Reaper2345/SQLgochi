import { Head, Link, useForm, usePage } from '@inertiajs/react';
import GameLayout from '../Layouts/GameLayout';
import PetAvatar, { type EquippedSkin } from '../Components/Pet/PetAvatar';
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

interface ProfileProps {
    profile: PublicProfile;
    pet: ProfilePet | null;
    skin: EquippedSkin | null;
    stats: ProfileStats;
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
            className={`${dimensions} flex shrink-0 items-center justify-center rounded-2xl border border-cyan-300/20 bg-gradient-to-br from-cyan-300/[0.12] to-transparent font-semibold text-cyan-100 shadow-glow`}
        >
            {initials(profile.name)}
        </span>
    );
}

export default function Profile({ profile, pet, skin, stats, isOwner }: ProfileProps) {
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
            title={isOwner ? 'My profile' : profile.name}
            eyebrow={isOwner ? 'Personal dossier' : 'Public dossier'}
            subtitle={
                isOwner
                    ? 'Your identity in the exchange — avatar, bio and public stats.'
                    : `Public record of ${profile.name}.`
            }
            actions={
                <div className="flex items-center gap-2">
                    {viewer?.role === 'admin' && (
                        <Link href="/admin" className="btn-ghost px-3 py-2 text-xs">
                            Admin
                        </Link>
                    )}
                    {isOwner ? (
                        <Link href="/pets" className="btn-primary px-3 py-2 text-xs">
                            My pets
                        </Link>
                    ) : (
                        <Link href="/leaderboard" className="btn-ghost px-3 py-2 text-xs">
                            Leaderboard
                        </Link>
                    )}
                </div>
            }
        >
            <Head title={isOwner ? 'My profile' : profile.name} />

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(300px,1fr)]">
                <section className="panel overflow-hidden">
                    <div className="panel-header">
                        <span className="mono-label">Identity</span>
                        <div className="flex items-center gap-2">
                            {profile.is_banned && (
                                <span className="rounded-full border border-rose-400/30 bg-rose-400/[0.1] px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-rose-200">
                                    banned
                                </span>
                            )}
                            <span
                                className={`rounded-full border px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em] ${
                                    profile.role === 'admin'
                                        ? 'border-violet-300/25 bg-violet-300/[0.08] text-violet-200'
                                        : 'border-emerald-300/15 bg-emerald-300/[0.05] text-emerald-200/80'
                                }`}
                            >
                                {profile.role}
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
                                    <p className="mt-1 truncate font-mono text-[11px] text-slate-500">
                                        {profile.email}
                                    </p>
                                )}
                                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-slate-600">
                                    joined {joinedLabel(profile.joined_at)}
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
                                <p className="mono-label">Balance</p>
                                <p className="mt-2 font-mono text-lg text-cyan-200">
                                    {formatYuan(profile.balance)}
                                </p>
                            </div>
                            <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
                                <p className="mono-label">Completed orders</p>
                                <p className="mt-2 font-mono text-lg text-slate-200">
                                    {stats.completed_orders}
                                </p>
                            </div>
                            <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
                                <p className="mono-label">Total earned</p>
                                <p className="mt-2 font-mono text-lg text-amber-200">
                                    {formatYuan(stats.total_earned)}
                                </p>
                            </div>
                            <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
                                <p className="mono-label">Collection</p>
                                <p className="mt-2 font-mono text-sm text-slate-300">
                                    {stats.pets} pets · {stats.skins} skins
                                </p>
                            </div>
                        </div>

                        <div className="mt-5 rounded-xl border border-white/[0.07] bg-ink-950/35 p-4">
                            <p className="mono-label">Bio</p>
                            <p className="mt-2 text-sm leading-relaxed text-slate-400">
                                {profile.bio || 'No bio yet.'}
                            </p>
                        </div>
                    </div>

                    {isOwner && (
                        <div className="border-t border-white/[0.06] p-5 sm:p-6">
                            <p className="mono-label">Edit profile</p>

                            <div className="mt-4 grid gap-5 sm:grid-cols-2">
                                <form onSubmit={submitAvatar} className="space-y-2">
                                    <label htmlFor="avatar" className="field-label">
                                        Avatar
                                    </label>
                                    <input
                                        id="avatar"
                                        type="file"
                                        accept="image/jpeg,image/png"
                                        onChange={(event) =>
                                            avatarForm.setData('avatar', event.target.files?.[0] ?? null)
                                        }
                                        className="w-full rounded-xl border border-white/10 bg-ink-950/70 px-3 py-2 text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-cyan-300 file:px-3 file:py-1.5 file:text-[11px] file:font-semibold file:text-ink-950"
                                    />
                                    <p className="text-[10px] text-slate-600">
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
                                        <p className="font-mono text-[10px] text-slate-500">
                                            {avatarForm.progress.percentage}%
                                        </p>
                                    )}
                                </form>

                                <form onSubmit={submitBio} className="space-y-2">
                                    <label htmlFor="bio" className="field-label">
                                        Bio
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
                        <p className="mono-label">Active companion</p>

                        {pet ? (
                            <div className="mt-4">
                                <div className="flex items-center justify-center py-2">
                                    <PetAvatar type={pet.type} skin={skin} emojiClassName="text-[68px]" />
                                </div>
                                <p className="mt-2 text-center text-sm font-semibold text-white">
                                    {pet.name}
                                </p>
                                <p className="mt-1 text-center font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500">
                                    {petVisuals[pet.type]?.label ?? pet.type} · Lv. {pet.level}
                                </p>

                                {skin && (
                                    <p className="mt-2 text-center font-mono text-[9.5px] uppercase tracking-[0.12em] text-cyan-200/80">
                                        wearing {skin.name}
                                    </p>
                                )}

                                <div className="mt-4 space-y-2">
                                    <div>
                                        <div className="mb-1 flex justify-between font-mono text-[9.5px] text-slate-500">
                                            <span>hunger</span>
                                            <span>{pet.hunger} / 100</span>
                                        </div>
                                        <div className="stat-bar">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-300"
                                                style={{ width: `${pet.hunger}%` }}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <div className="mb-1 flex justify-between font-mono text-[9.5px] text-slate-500">
                                            <span>happiness</span>
                                            <span>{pet.happiness} / 100</span>
                                        </div>
                                        <div className="stat-bar">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-amber-300 to-orange-400"
                                                style={{ width: `${pet.happiness}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <p className="mt-3 text-xs text-slate-500">No active companion.</p>
                        )}
                    </section>

                    {isOwner && (
                        <section className="panel p-5 sm:p-6">
                            <p className="mono-label">Shortcuts</p>
                            <div className="mt-3 grid gap-2">
                                <Link href="/pets" className="btn-ghost w-full justify-between py-2 text-xs">
                                    My pets <span className="text-slate-600">→</span>
                                </Link>
                                <Link href="/auction" className="btn-ghost w-full justify-between py-2 text-xs">
                                    Auction <span className="text-slate-600">→</span>
                                </Link>
                                <Link href="/shop" className="btn-ghost w-full justify-between py-2 text-xs">
                                    Pet shop <span className="text-slate-600">→</span>
                                </Link>
                            </div>
                        </section>
                    )}
                </div>
            </div>
        </GameLayout>
    );
}
