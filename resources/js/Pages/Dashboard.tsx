import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import GameLayout from '../Layouts/GameLayout';
import SkillCheckModal from '../Components/Pet/SkillCheckModal';
import PetAvatar, { type EquippedSkin } from '../Components/Pet/PetAvatar';
import type { Pet, SharedProps } from '../types';
import { clampPercent, formatYuan, petVisuals } from '../lib/utils';

interface DashboardProps {
    pet: Pet | null;
    pets: Pet[];
    equippedSkin: EquippedSkin | null;
}

function hungerTone(value: number): string {
    if (value < 30) return 'from-rose-400 to-rose-300';
    if (value < 60) return 'from-amber-400 to-yellow-300';
    return 'from-cyan-400 to-emerald-300';
}

function happinessTone(value: number): string {
    if (value < 30) return 'from-rose-400 to-rose-300';
    if (value < 60) return 'from-amber-400 to-orange-300';
    return 'from-amber-300 to-orange-400';
}

function moodFor(pet: Pet | null): { label: string; className: string } {
    if (!pet) {
        return {
            label: 'Unassigned',
            className: 'border-white/10 bg-white/[0.04] text-slate-400',
        };
    }

    if (pet.hunger < 25) {
        return {
            label: 'Starving',
            className: 'border-rose-300/20 bg-rose-300/[0.08] text-rose-200',
        };
    }

    if (pet.happiness < 30) {
        return {
            label: 'Restless',
            className: 'border-amber-300/20 bg-amber-300/[0.08] text-amber-200',
        };
    }

    if (pet.hunger < 55) {
        return {
            label: 'Hungry',
            className: 'border-amber-300/20 bg-amber-300/[0.06] text-amber-200/90',
        };
    }

    if (pet.happiness >= 75) {
        return {
            label: 'Thriving',
            className: 'border-emerald-300/20 bg-emerald-300/[0.07] text-emerald-200',
        };
    }

    return {
        label: 'Content',
        className: 'border-cyan-300/20 bg-cyan-300/[0.06] text-cyan-200',
    };
}

export default function Dashboard({ pet, pets, equippedSkin }: DashboardProps) {
    const { auth } = usePage<SharedProps>().props;
    const user = auth.user;
    const firstName = user?.name.split(' ')[0] ?? 'Architect';
    const visual = pet ? petVisuals[pet.type] : null;
    const hunger = clampPercent(pet?.hunger ?? 0);
    const happiness = clampPercent(pet?.happiness ?? 0);
    const nextLevelXp = (pet?.level ?? 1) * 250;
    const xpProgress = pet ? clampPercent((pet.experience / nextLevelXp) * 100) : 0;
    const mood = moodFor(pet);
    const [skillOpen, setSkillOpen] = useState(false);

    const playWithPet = () => router.post('/pet/play', {}, { preserveScroll: true });
    const washPet = () => router.post('/pet/wash', {}, { preserveScroll: true });

    return (
        <GameLayout
            title="Dashboard"
            eyebrow="Architect console"
            subtitle={`Welcome back, ${firstName}. Your companion, your balance and the next contract — all in one place.`}
            actions={
                <>
                    <span
                        className="rounded-xl border border-amber-300/20 bg-amber-300/[0.07] px-3 py-2 font-mono text-xs text-amber-200"
                        title="Available balance"
                    >
                        {formatYuan(user?.balance ?? 0)}
                    </span>
                    <Link href="/orders" className="btn-ghost hidden sm:inline-flex">
                        Order board
                    </Link>
                    <Link href="/orders" className="btn-primary">
                        Find Order
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-4 w-4"
                            aria-hidden="true"
                        >
                            <path d="M5 12h14M13 6l6 6-6 6" />
                        </svg>
                    </Link>
                </>
            }
        >
            <Head title="Dashboard" />

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)]">
                <section className="panel overflow-hidden">
                    <div className="panel-header">
                        <div className="flex items-center gap-2.5">
                            <span className="relative flex h-1.5 w-1.5">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-300 opacity-50" />
                                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-300" />
                            </span>
                            <span className="mono-label">Active companion</span>
                        </div>
                        <span
                            className={`rounded-full border px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.16em] ${mood.className}`}
                        >
                            {mood.label}
                        </span>
                    </div>

                    <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-[220px_minmax(0,1fr)]">
                        <div
                            className={`relative overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br ${
                                visual?.accent ?? 'from-slate-400/10 to-slate-500/5'
                            } p-4`}
                        >
                            <div className="pointer-events-none absolute inset-0 opacity-30 [background-image:linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:100%_7px]" />
                            <div className="relative flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.18em] text-slate-500">
                                <span>Specimen</span>
                                <span>{pet ? `#${String(pet.id).padStart(3, '0')}` : '—'}</span>
                            </div>

                            <div className="relative flex h-40 items-center justify-center">
                                <div className="absolute h-28 w-28 rounded-full border border-white/[0.08]" />
                                <div className="absolute h-36 w-36 rounded-full border border-dashed border-white/[0.07]" />
                                <div
                                    className={`relative drop-shadow-[0_18px_30px_rgba(0,0,0,0.55)] ${
                                        pet ? 'animate-float' : 'opacity-40 grayscale'
                                    }`}
                                >
                                    {pet ? (
                                        <PetAvatar
                                            type={pet.type}
                                            skin={equippedSkin}
                                            emojiClassName="text-[86px]"
                                        />
                                    ) : (
                                        <span className="text-[86px] leading-none">🥚</span>
                                    )}
                                </div>
                            </div>

                            <div className="relative flex items-center justify-between rounded-lg border border-white/[0.08] bg-ink-950/35 px-2.5 py-2 font-mono text-[9px] uppercase tracking-[0.14em]">
                                <span className="text-slate-500">
                                    {visual?.label ?? 'No data'}
                                </span>
                                <span className="text-cyan-200">Lv. {pet?.level ?? '—'}</span>
                            </div>
                        </div>

                        <div className="flex min-w-0 flex-col justify-between">
                            <div>
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <p className="mono-label">
                                            {visual?.label ?? 'Companion slot'}
                                        </p>
                                        <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-white">
                                            {pet?.name ?? 'No active pet'}
                                        </h2>
                                    </div>
                                    <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-slate-500">
                                        {pet?.is_dead ? 'offline' : 'alive'}
                                    </span>
                                </div>
                                <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-400">
                                    {pet
                                        ? 'Keep hunger and happiness above the red line. A stable companion earns experience with every completed contract.'
                                        : 'A companion will appear here once one is assigned to your account. Your habitat is ready and waiting.'}
                                </p>

                                <div className="mt-6 space-y-5">
                                    <div>
                                        <div className="mb-2 flex items-end justify-between gap-4">
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs font-medium text-slate-300">
                                                    Hunger
                                                </span>
                                                <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-600">
                                                    satiety
                                                </span>
                                            </div>
                                            <span className="font-mono text-xs text-slate-300">
                                                {hunger} / 100
                                            </span>
                                        </div>
                                        <div className="stat-bar">
                                            <div
                                                className={`h-full rounded-full bg-gradient-to-r transition-all duration-700 ${hungerTone(
                                                    hunger,
                                                )}`}
                                                style={{ width: `${hunger}%` }}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <div className="mb-2 flex items-end justify-between gap-4">
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs font-medium text-slate-300">
                                                    Happiness
                                                </span>
                                                <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-600">
                                                    mood
                                                </span>
                                            </div>
                                            <span className="font-mono text-xs text-slate-300">
                                                {happiness} / 100
                                            </span>
                                        </div>
                                        <div className="stat-bar">
                                            <div
                                                className={`h-full rounded-full bg-gradient-to-r transition-all duration-700 ${happinessTone(
                                                    happiness,
                                                )}`}
                                                style={{ width: `${happiness}%` }}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <div className="mb-2 flex items-end justify-between gap-4">
                                            <span className="text-xs font-medium text-slate-300">
                                                Experience
                                            </span>
                                            <span className="font-mono text-xs text-slate-500">
                                                {pet?.experience ?? 0} / {nextLevelXp} XP
                                            </span>
                                        </div>
                                        <div className="stat-bar">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-violet-400 to-fuchsia-300 transition-all duration-700"
                                                style={{ width: `${xpProgress}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-6 flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={() => setSkillOpen(true)}
                                    disabled={!pet}
                                    className="btn-primary px-4 py-2 text-xs"
                                >
                                    Покормить
                                </button>
                                <button
                                    type="button"
                                    onClick={playWithPet}
                                    disabled={!pet}
                                    className="btn-ghost px-4 py-2 text-xs"
                                >
                                    Поиграть
                                </button>
                                <button
                                    type="button"
                                    onClick={washPet}
                                    disabled={!pet}
                                    className="btn-ghost px-4 py-2 text-xs"
                                >
                                    Помыть
                                </button>
                                <Link href="/macros" className="btn-ghost px-4 py-2 text-xs">
                                    Macros
                                </Link>
                            </div>

                            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-4">
                                <span className="rounded-md border border-white/[0.07] bg-white/[0.025] px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-500">
                                    Level {pet?.level ?? '—'}
                                </span>
                                <span className="rounded-md border border-white/[0.07] bg-white/[0.025] px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-500">
                                    {pet?.experience ?? 0} XP
                                </span>
                                <span className="rounded-md border border-white/[0.07] bg-white/[0.025] px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-500">
                                    {pet?.is_active ? 'Active slot' : 'Inactive'}
                                </span>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="space-y-5">
                    <section className="panel relative overflow-hidden p-5 sm:p-6">
                        <div className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-cyan-300/[0.08] blur-2xl" />
                        <div className="relative flex items-start justify-between">
                            <div>
                                <p className="mono-label">Available balance</p>
                                <p className="mt-3 text-[2.2rem] font-semibold leading-none tracking-tight text-white">
                                    {formatYuan(user?.balance ?? 0)}
                                </p>
                            </div>
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-300/20 bg-amber-300/[0.07] font-mono text-lg text-amber-200">
                                ¥
                            </span>
                        </div>
                        <p className="relative mt-3 text-xs leading-relaxed text-slate-500">
                            Yuan earned from client contracts. Spend it on food, skills and
                            cosmetics for your companion.
                        </p>

                        <div className="relative mt-5 grid grid-cols-2 gap-2">
                            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                                <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-slate-600">
                                    Account
                                </p>
                                <p className="mt-1.5 truncate text-xs font-medium text-slate-300">
                                    {user?.role === 'admin' ? 'Administrator' : 'Architect'}
                                </p>
                            </div>
                            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                                <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-slate-600">
                                    Status
                                </p>
                                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-emerald-200">
                                    <span className="h-1 w-1 rounded-full bg-emerald-300" />
                                    Verified
                                </p>
                            </div>
                        </div>
                    </section>

                    <section className="panel p-5 sm:p-6">
                        <div className="flex items-center justify-between">
                            <p className="mono-label">Daily protocol</p>
                            <span className="font-mono text-[9px] text-slate-600">
                                00:00 UTC
                            </span>
                        </div>
                        <ul className="mt-4 space-y-3">
                            {[
                                ['01', 'Keep hunger above 30'],
                                ['02', 'Complete one client order'],
                                ['03', 'Log a clean SQL query'],
                            ].map(([step, label]) => (
                                <li key={step} className="flex items-center gap-3">
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-white/[0.025] font-mono text-[9px] text-slate-500">
                                        {step}
                                    </span>
                                    <span className="text-xs text-slate-400">{label}</span>
                                    <span className="ml-auto h-3.5 w-3.5 rounded-full border border-white/10" />
                                </li>
                            ))}
                        </ul>
                        <p className="mt-4 border-t border-white/[0.06] pt-3 text-[10px] leading-relaxed text-slate-600">
                            Feed, play and wash to keep the loop alive. Perfect feeds need a hit
                            in the green zone.
                        </p>
                    </section>
                </div>
            </div>

            <section className="panel mt-5 p-5 sm:p-6">
                <div className="flex items-center justify-between">
                    <p className="mono-label">Companion roster</p>
                    <Link
                        href="/pets"
                        className="font-mono text-[10px] uppercase tracking-[0.14em] text-cyan-200/80 transition hover:text-cyan-100"
                    >
                        Manage →
                    </Link>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {pets.map((rosterPet) => (
                        <div
                            key={rosterPet.id}
                            className={`rounded-xl border p-3 ${
                                rosterPet.is_active
                                    ? 'border-cyan-300/30 bg-cyan-300/[0.05]'
                                    : 'border-white/[0.07] bg-white/[0.02]'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <p className="truncate text-xs font-medium text-slate-200">
                                    {rosterPet.name}
                                </p>
                                <span className="shrink-0 font-mono text-[9px] uppercase text-slate-500">
                                    Lv.{rosterPet.level}
                                </span>
                            </div>
                            <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-600">
                                {petVisuals[rosterPet.type]?.label ?? rosterPet.type}
                            </p>
                            <div className="mt-2 flex items-center justify-between">
                                {rosterPet.is_active ? (
                                    <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-emerald-300">
                                        active
                                    </span>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            router.post(
                                                `/pets/${rosterPet.id}/activate`,
                                                {},
                                                { preserveScroll: true },
                                            )
                                        }
                                        className="font-mono text-[9px] uppercase tracking-[0.12em] text-cyan-200/80 transition hover:text-cyan-100"
                                    >
                                        activate
                                    </button>
                                )}
                                <span className="font-mono text-[9px] text-slate-600">
                                    {rosterPet.hunger}/{rosterPet.happiness}
                                </span>
                            </div>
                        </div>
                    ))}

                    {pets.length === 0 && (
                        <p className="text-xs leading-relaxed text-slate-500">
                            Питомцев пока нет — выиграйте их на колесе фортуны.
                        </p>
                    )}
                </div>
            </section>

            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <Link
                    href="/orders"
                    className="panel group p-5 transition duration-200 hover:border-cyan-300/20 hover:bg-ink-900/90 sm:p-6"
                >
                    <div className="flex items-start justify-between">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-300/15 bg-cyan-300/[0.06] text-cyan-200">
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="h-[18px] w-[18px]"
                                aria-hidden="true"
                            >
                                <path d="M8 4.5h8a1.5 1.5 0 0 1 1.5 1.5v14l-2.25-1.5L13 20l-2.5-1.5L8.5 20V6A1.5 1.5 0 0 1 10 4.5Z" />
                                <path d="M10.5 9h3M10.5 12.5h3" />
                            </svg>
                        </span>
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-4 w-4 text-slate-600 transition group-hover:text-cyan-200"
                            aria-hidden="true"
                        >
                            <path d="M7 17 17 7M9 7h8v8" />
                        </svg>
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-white">Order board</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                        Pick up a contract, study the blueprint and earn Yuan.
                    </p>
                </Link>

                <Link
                    href="/shop"
                    className="panel group p-5 transition duration-200 hover:border-amber-300/20 hover:bg-ink-900/90 sm:p-6"
                >
                    <div className="flex items-start justify-between">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-300/15 bg-amber-300/[0.06] text-amber-200">
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="h-[18px] w-[18px]"
                                aria-hidden="true"
                            >
                                <path d="M4 9h16l-1.2 10.2a2 2 0 0 1-2 1.8H7.2a2 2 0 0 1-2-1.8L4 9Z" />
                                <path d="M8.5 9V7a3.5 3.5 0 1 1 7 0v2" />
                            </svg>
                        </span>
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-4 w-4 text-slate-600 transition group-hover:text-amber-200"
                            aria-hidden="true"
                        >
                            <path d="M7 17 17 7M9 7h8v8" />
                        </svg>
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-white">Pet shop</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                        Food and toys for the companion you protect.
                    </p>
                </Link>

                <Link
                    href="/wheel"
                    className="panel group p-5 transition duration-200 hover:border-rose-300/20 hover:bg-ink-900/90 sm:p-6"
                >
                    <div className="flex items-start justify-between">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-rose-300/15 bg-rose-300/[0.06] text-rose-200">
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="h-[18px] w-[18px]"
                                aria-hidden="true"
                            >
                                <circle cx="12" cy="12" r="8.5" />
                                <path d="M12 3.5v17M3.5 12h17M5.9 5.9l12.2 12.2M18.1 5.9L5.9 18.1" />
                            </svg>
                        </span>
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-4 w-4 text-slate-600 transition group-hover:text-rose-200"
                            aria-hidden="true"
                        >
                            <path d="M7 17 17 7M9 7h8v8" />
                        </svg>
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-white">Wheel of Fortune</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                        Spin for skins, food and new companions.
                    </p>
                </Link>

                <Link
                    href="/leaderboard"
                    className="panel group p-5 transition duration-200 hover:border-violet-300/20 hover:bg-ink-900/90 sm:p-6"
                >
                    <div className="flex items-start justify-between">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-violet-300/15 bg-violet-300/[0.06] text-violet-200">
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="h-[18px] w-[18px]"
                                aria-hidden="true"
                            >
                                <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" />
                                <path d="M7 6H4.5v2A3.5 3.5 0 0 0 8 11.5M17 6h2.5v2a3.5 3.5 0 0 1-3.5 3.5" />
                            </svg>
                        </span>
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-4 w-4 text-slate-600 transition group-hover:text-violet-200"
                            aria-hidden="true"
                        >
                            <path d="M7 17 17 7M9 7h8v8" />
                        </svg>
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-white">Leaderboard</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                        See which architects currently own the richest exchanges.
                    </p>
                </Link>
            </div>

            <SkillCheckModal
                open={skillOpen}
                title="Кормление"
                onClose={() => setSkillOpen(false)}
                onResult={(level) => {
                    setSkillOpen(false);
                    router.post('/pet/feed', { success_level: level }, { preserveScroll: true });
                }}
            />
        </GameLayout>
    );
}
