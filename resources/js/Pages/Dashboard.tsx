import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import GameLayout from '../Layouts/GameLayout';
import SkillCheckModal, { type SkillChallenge } from '../Components/Pet/SkillCheckModal';
import PetAvatar, { type SkinLayer } from '../Components/Pet/PetAvatar';
import type { Pet, SharedProps } from '../types';
import { clampPercent, formatYuan, petVisuals } from '../lib/utils';
import { DEFAULT_PREFERENCES, loadPreferences, savePreferences } from '../lib/preferences';
import type { Preferences } from '../lib/preferences';
import { isPushSubscribed, pushSupported, subscribeToPush, unsubscribeFromPush } from '../lib/push';

interface AchievementRow {
    key: string;
    title: string;
    description: string;
    icon: string;
    reward: number;
    unlocked: boolean;
    progress?: { current: number; target: number; percent: number };
}

interface DashboardProps {
    pet: Pet | null;
    pets: Pet[];
    equippedSkins: SkinLayer[];
    push: { enabled: boolean; public_key: string | null };
    dailyTasks: Array<{ key: string; label: string; reward: number; done: boolean }>;
    skills: Array<{ key: string; title: string; description: string; level: number; max: number; next_cost: number | null }>;
    achievements: AchievementRow[];
    daily: { streak: number; claimed_today: boolean; next_amount: number };
    dailyOrder: { id: number; title: string; reward: number; bonus_percent: number; bonus: number; owner: string | null; is_mine: boolean } | null;
}

function hungerTone(value: number): string {
    if (value < 30) return 'from-[#b57d76] to-[#c98f87]';
    if (value < 60) return 'from-amber-400 to-[#e0cb96]';
    return 'from-[#c9a961] to-[#9caf8e]';
}

function happinessTone(value: number): string {
    if (value < 30) return 'from-[#b57d76] to-[#c98f87]';
    if (value < 60) return 'from-amber-400 to-orange-300';
    return 'from-[#c9a961] to-[#8a7442]';
}

function moodFor(pet: Pet | null): { label: string; className: string } {
    if (!pet) {
        return {
            label: 'Нет питомца',
            className: 'border-white/10 bg-white/[0.04] text-neutral-400',
        };
    }

    if (pet.hunger < 25) {
        return {
            label: 'Голодает',
            className: 'border-[#c98f87]/20 bg-[#c98f87]/[0.08] text-rose-200',
        };
    }

    if (pet.happiness < 30) {
        return {
            label: 'Беспокоен',
            className: 'border-[#c9a961]/20 bg-[#c9a961]/[0.08] text-[#e0cb96]',
        };
    }

    if (pet.hunger < 55) {
        return {
            label: 'Голоден',
            className: 'border-[#c9a961]/20 bg-[#c9a961]/[0.06] text-[#e0cb96]/90',
        };
    }

    if (pet.happiness >= 75) {
        return {
            label: 'Процветает',
            className: 'border-[#9caf8e]/20 bg-[#9caf8e]/[0.07] text-[#b3c4a6]',
        };
    }

    return {
        label: 'Доволен',
        className: 'border-[#c9a961]/20 bg-[#c9a961]/[0.06] text-[#e0cb96]',
    };
}

export default function Dashboard({ pet, pets, equippedSkins, achievements, daily, dailyOrder , push , dailyTasks , skills }: DashboardProps) {
    const { auth } = usePage<SharedProps>().props;
    const user = auth.user;
    const firstName = user?.name.split(' ')[0] ?? 'Архитектор';
    const visual = pet ? petVisuals[pet.type] : null;
    const hunger = clampPercent(pet?.hunger ?? 0);
    const happiness = clampPercent(pet?.happiness ?? 0);
    const nextLevelXp = (pet?.level ?? 1) * 250;
    const xpProgress = pet ? clampPercent((pet.experience / nextLevelXp) * 100) : 0;
    const mood = moodFor(pet);
    const [skillOpen, setSkillOpen] = useState(false);
    const [skillChallenge, setSkillChallenge] = useState<SkillChallenge | null>(null);
    const [skillBusy, setSkillBusy] = useState(false);
    const [skillError, setSkillError] = useState<string | null>(null);
    const timezone = usePage<SharedProps>().props.timezone ?? 'UTC';
    const [prefs, setPrefs] = useState<Preferences>(DEFAULT_PREFERENCES);
    const [pushBusy, setPushBusy] = useState(false);
    const [pushOn, setPushOn] = useState(false);
    const [pushMessage, setPushMessage] = useState<string | null>(null);

    useEffect(() => {
        if (push.enabled) {
            void isPushSubscribed().then(setPushOn);
        }
    }, [push.enabled]);

    const togglePush = async () => {
        if (!push.public_key) return;

        setPushBusy(true);
        setPushMessage(null);

        const error = pushOn ? await unsubscribeFromPush() : await subscribeToPush(push.public_key);

        setPushOn(!pushOn && error === null);
        setPushMessage(error);
        setPushBusy(false);
    };

    useEffect(() => {
        setPrefs(loadPreferences());
    }, []);

    const openSkillCheck = async () => {
        setSkillBusy(true);
        setSkillError(null);

        try {
            const response = await fetch('/pet/skill-challenge', {
                headers: { Accept: 'application/json' },
                credentials: 'same-origin',
            });

            if (!response.ok) {
                throw new Error('challenge');
            }

            const payload = (await response.json()) as {
                challenge: string;
                target: number;
                direction: 'cw' | 'ccw';
            };

            setSkillChallenge({
                id: payload.challenge,
                target: payload.target,
                direction: payload.direction,
            });
            setSkillOpen(true);
        } catch {
            setSkillError('Не удалось начать проверку. Попробуйте ещё раз.');
        } finally {
            setSkillBusy(false);
        }
    };

    const updatePrefs = (next: Preferences) => {
        setPrefs(next);
        savePreferences(next);
    };

    const playWithPet = () => router.post('/pet/play', {}, { preserveScroll: true });
    const washPet = () => router.post('/pet/wash', {}, { preserveScroll: true });

    return (
        <GameLayout
            title="Дашборд"
            eyebrow="Консоль архитектора"
            subtitle={`С возвращением, ${firstName}. Ваш питомец, баланс и следующий заказ — всё в одном месте.`}
            actions={
                <>
                    <span
                        className="rounded-xl border border-[#c9a961]/20 bg-[#c9a961]/[0.07] px-3 py-2 font-sans text-xs text-[#e0cb96]"
                        title="Доступный баланс"
                    >
                        {formatYuan(user?.balance ?? 0)}
                    </span>
                    <Link href="/orders" className="btn-ghost hidden sm:inline-flex">
                        Доска заказов
                    </Link>
                    <Link href="/orders" className="btn-primary">
                        Найти заказ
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
            <Head title="Дашборд" />

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)]">
                <section className="panel overflow-hidden">
                    <div className="panel-header">
                        <div className="flex items-center gap-2.5">
                            <span className="relative flex h-1.5 w-1.5">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#c9a961] opacity-50" />
                                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#c9a961]" />
                            </span>
                            <span className="mono-label">Активный питомец</span>
                        </div>
                        <span
                            className={`rounded-full border px-2.5 py-1 font-sans text-[12px] uppercase tracking-[0.16em] ${mood.className}`}
                        >
                            {mood.label}
                        </span>
                    </div>

                    <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-[280px_minmax(0,1fr)]">
                        <div
                            className={`relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br ${
                                visual?.accent ?? 'from-neutral-400/10 to-neutral-500/5'
                            } p-4`}
                        >
                            <div className="pointer-events-none absolute inset-0 opacity-30 [background-image:linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:100%_7px]" />
                            <div className="relative flex items-center justify-between font-sans text-[12px] uppercase tracking-[0.18em] text-neutral-500">
                                <span>Образец</span>
                                <span>{pet ? `#${String(pet.id).padStart(3, '0')}` : '—'}</span>
                            </div>

                            <div className="relative flex min-h-[280px] flex-1 items-center justify-center py-4">
                                <div className="absolute h-52 w-52 rounded-full border border-white/[0.08]" />
                                <div className="absolute h-60 w-60 rounded-full border border-dashed border-white/[0.07]" />
                                <div
                                    className={`relative drop-shadow-[0_18px_30px_rgba(0,0,0,0.55)] ${
                                        pet ? 'animate-float' : 'opacity-40 grayscale'
                                    }`}
                                >
                                    {pet ? (
                                        <PetAvatar
                                            type={pet.type}
                                            skins={equippedSkins}
                                            size={200} animated
                                        />
                                    ) : (
                                        <span className="text-[86px] leading-none">🥚</span>
                                    )}
                                </div>
                            </div>

                            <div className="relative mt-4 flex items-center justify-between rounded-lg border border-white/[0.08] bg-ink-950/35 px-2.5 py-2 font-sans text-[12px] uppercase tracking-[0.14em]">
                                <span className="text-neutral-500">
                                    {visual?.label ?? 'Нет данных'}
                                </span>
                                <span className="text-[#e0cb96]">Lv. {pet?.level ?? '—'}</span>
                            </div>
                        </div>

                        <div className="flex min-w-0 flex-col justify-between">
                            <div>
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <p className="mono-label">
                                            {visual?.label ?? 'Слот питомца'}
                                        </p>
                                        <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-white">
                                            {pet?.name ?? 'Нет активного питомца'}
                                        </h2>
                                    </div>
                                    <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-1 font-sans text-[12px] uppercase tracking-[0.14em] text-neutral-500">
                                        {pet?.is_dead ? 'не в сети' : 'жив'}
                                    </span>
                                </div>
                                <p className="mt-3 max-w-lg text-sm leading-relaxed text-neutral-400">
                                    {pet
                                        ? 'Держите сытость и настроение выше красной линии. Питомец получает опыт за каждый сданный заказ.'
                                        : 'Питомец появится здесь, когда его выдадут. Дом уже готов.'}
                                </p>

                                <div className="mt-6 space-y-5">
                                    <div>
                                        <div className="mb-2 flex items-end justify-between gap-4">
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs font-medium text-neutral-300">
                                                    Сытость
                                                </span>
                                            </div>
                                            <span className="font-sans text-xs text-neutral-300">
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
                                                <span className="text-xs font-medium text-neutral-300">
                                                    Настроение
                                                </span>
                                            </div>
                                            <span className="font-sans text-xs text-neutral-300">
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
                                            <span className="text-xs font-medium text-neutral-300">
                                                Опыт
                                            </span>
                                            <span className="font-sans text-xs text-neutral-500">
                                                {pet?.experience ?? 0} / {nextLevelXp} XP
                                            </span>
                                        </div>
                                        <div className="stat-bar">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-[#a394b4] to-fuchsia-300 transition-all duration-700"
                                                style={{ width: `${xpProgress}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-6 flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={() => void openSkillCheck()}
                                    disabled={!pet || skillBusy}
                                    className="btn-primary px-4 py-2 text-xs"
                                >
                                    Покормить
                                </button>
                                {skillError && (
                                    <p className="w-full text-xs text-[#c98f87]">{skillError}</p>
                                )}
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
                                    Макросы
                                </Link>
                            </div>

                            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-4">
                                <span className="rounded-md border border-white/[0.07] bg-white/[0.025] px-2.5 py-1 font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-500">
                                    Уровень {pet?.level ?? '—'}
                                </span>
                                <span className="rounded-md border border-white/[0.07] bg-white/[0.025] px-2.5 py-1 font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-500">
                                    {pet?.experience ?? 0} XP
                                </span>
                                <span className="rounded-md border border-[#c9a961]/25 bg-[#c9a961]/[0.06] px-2.5 py-1 font-sans text-[12px] uppercase tracking-[0.12em] text-[#e0cb96]">
                                    Стадия: {pet?.stage ?? '—'}
                                </span>
                                <span className="rounded-md border border-white/[0.07] bg-white/[0.025] px-2.5 py-1 font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-500">
                                    {pet?.is_active ? 'Активный слот' : 'Неактивен'}
                                </span>
                                {pet?.care && (
                                    <span className={`rounded-md border border-white/[0.08] bg-white/[0.025] px-2.5 py-1 font-sans text-[12px] uppercase tracking-[0.12em] ${pet.care.tone}`}>
                                        Уход: {pet.care.label}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </section>

                <div className="space-y-5">
                    <section className="panel relative overflow-hidden p-5 sm:p-6">
                        <div className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-[#c9a961]/[0.08] blur-2xl" />
                        <div className="relative flex items-start justify-between">
                            <div>
                                <p className="mono-label">Доступный баланс</p>
                                <p className="mt-3 text-[2.2rem] font-semibold leading-none tracking-tight text-white">
                                    {formatYuan(user?.balance ?? 0)}
                                </p>
                            </div>
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#c9a961]/20 bg-[#c9a961]/[0.07] font-sans text-lg text-[#e0cb96]">
                                ¥
                            </span>
                        </div>
                        <p className="relative mt-3 text-xs leading-relaxed text-neutral-500">
                            Юани за сданные заказы. Тратьте их на еду, навыки и
                            косметику для питомца.
                        </p>

                        <div className="relative mt-5 grid grid-cols-2 gap-2">
                            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                                <p className="font-sans text-[12px] uppercase tracking-[0.16em] text-neutral-600">Аккаунт</p>
                                <p className="mt-1.5 truncate text-xs font-medium text-neutral-300">
                                    {user?.role === 'admin' ? 'Administrator' : 'Архитектор'}
                                </p>
                            </div>
                            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                                <p className="font-sans text-[12px] uppercase tracking-[0.16em] text-neutral-600">
                                    Статус
                                </p>
                                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#b3c4a6]">
                                    <span className="h-1 w-1 rounded-full bg-[#9caf8e]" />Подтверждён</p>
                            </div>
                        </div>
                    </section>

                    <section className="panel p-5 sm:p-6">
                        <div className="flex items-center justify-between">
                            <p className="mono-label">Ежедневный протокол</p>
                            <span className="font-sans text-[12px] text-neutral-600">
                                {timezone} · 00:00
                            </span>
                        </div>
                        <ul className="mt-4 space-y-3">
                            {dailyTasks.map((task, index) => (
                            <li key={task.key} className="flex items-center gap-3">
                                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-sans text-[12px] ${task.done ? 'border-[#9caf8e]/30 bg-[#9caf8e]/[0.08] text-[#b3c4a6]' : 'border-white/[0.08] bg-white/[0.025] text-neutral-500'}`}>
                                    {task.done ? '✓' : String(index + 1).padStart(2, '0')}
                                </span>
                                <span className={`text-xs ${task.done ? 'text-neutral-500 line-through' : 'text-neutral-400'}`}>
                                    {task.label}
                                </span>
                                <span className="ml-auto font-sans text-[12px] text-[#e0cb96]">
                                    +{task.reward} ¥
                                </span>
                            </li>
                        ))}
                        </ul>
                        <p className="mt-4 border-t border-white/[0.06] pt-3 text-[12px] leading-relaxed text-neutral-600">
                            Кормите, играйте и мойте питомца. Идеальное кормление — попадание
                            в зелёную зону.
                        </p>
                    </section>
                </div>
            </div>

            <section className="panel mt-5 p-5 sm:p-6">
                <div className="flex items-center justify-between">
                    <p className="mono-label">Состав питомцев</p>
                    <Link
                        href="/pets"
                        className="font-sans text-[12px] uppercase tracking-[0.14em] text-[#e0cb96]/80 transition hover:text-cyan-100"
                    >
                        Управление →
                    </Link>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {pets.map((rosterPet) => (
                        <div
                            key={rosterPet.id}
                            className={`rounded-xl border p-3 ${
                                rosterPet.is_active
                                    ? 'border-[#c9a961]/30 bg-[#c9a961]/[0.05]'
                                    : 'border-white/[0.07] bg-white/[0.02]'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <p className="truncate text-xs font-medium text-slate-200">
                                    {rosterPet.name}
                                </p>
                                <span className="shrink-0 font-sans text-[12px] uppercase text-neutral-500">
                                    Lv.{rosterPet.level}
                                </span>
                            </div>
                            <p className="mt-0.5 font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">
                                {petVisuals[rosterPet.type]?.label ?? rosterPet.type}
                            </p>
                            <div className="mt-2 flex items-center justify-between">
                                {rosterPet.is_active ? (
                                    <span className="font-sans text-[12px] uppercase tracking-[0.12em] text-[#9caf8e]">активен</span>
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
                                        className="font-sans text-[12px] uppercase tracking-[0.12em] text-[#e0cb96]/80 transition hover:text-cyan-100"
                                    >активировать</button>
                                )}
                                <span className="font-sans text-[12px] text-neutral-600">
                                    {rosterPet.hunger}/{rosterPet.happiness}
                                </span>
                            </div>
                        </div>
                    ))}

                    {pets.length === 0 && (
                        <p className="text-xs leading-relaxed text-neutral-500">
                            Питомцев пока нет — выиграйте их на колесе фортуны.
                        </p>
                    )}
                </div>
            </section>

            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <Link
                    href="/orders"
                    className="panel group p-5 transition duration-200 hover:border-[#c9a961]/20 hover:bg-ink-900/90 sm:p-6"
                >
                    <div className="flex items-start justify-between">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#c9a961]/15 bg-[#c9a961]/[0.06] text-[#e0cb96]">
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
                            className="h-4 w-4 text-neutral-600 transition group-hover:text-[#e0cb96]"
                            aria-hidden="true"
                        >
                            <path d="M7 17 17 7M9 7h8v8" />
                        </svg>
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-white">Доска заказов</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
                        Берите заказ, изучайте бриф и зарабатывайте юани.
                    </p>
                </Link>

                <Link
                    href="/shop"
                    className="panel group p-5 transition duration-200 hover:border-[#c9a961]/20 hover:bg-ink-900/90 sm:p-6"
                >
                    <div className="flex items-start justify-between">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#c9a961]/15 bg-[#c9a961]/[0.06] text-[#e0cb96]">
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
                            className="h-4 w-4 text-neutral-600 transition group-hover:text-[#e0cb96]"
                            aria-hidden="true"
                        >
                            <path d="M7 17 17 7M9 7h8v8" />
                        </svg>
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-white">Зоомагазин</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
                        Еда и игрушки для вашего питомца.
                    </p>
                </Link>

                <Link
                    href="/wheel"
                    className="panel group p-5 transition duration-200 hover:border-[#c98f87]/20 hover:bg-ink-900/90 sm:p-6"
                >
                    <div className="flex items-start justify-between">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#c98f87]/15 bg-[#c98f87]/[0.06] text-rose-200">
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
                            className="h-4 w-4 text-neutral-600 transition group-hover:text-rose-200"
                            aria-hidden="true"
                        >
                            <path d="M7 17 17 7M9 7h8v8" />
                        </svg>
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-white">Колесо фортуны</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
                        Крутите за скины, еду и новых питомцев.
                    </p>
                </Link>

                <Link
                    href="/leaderboard"
                    className="panel group p-5 transition duration-200 hover:border-[#b8a9c9]/20 hover:bg-ink-900/90 sm:p-6"
                >
                    <div className="flex items-start justify-between">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#b8a9c9]/15 bg-[#b8a9c9]/[0.06] text-[#cfc3dd]">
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
                            className="h-4 w-4 text-neutral-600 transition group-hover:text-[#cfc3dd]"
                            aria-hidden="true"
                        >
                            <path d="M7 17 17 7M9 7h8v8" />
                        </svg>
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-white">Рейтинг</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
                        Смотрите, у кого сейчас самые богатые биржи.
                    </p>
                </Link>
            </div>

            <section className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
                <div className="panel p-5">
                    <p className="mono-label">Ежедневная серия</p>
                    <p className="mt-3 font-display text-3xl text-white">{daily.streak} дн.</p>
                    <p className="mt-2 text-xs leading-relaxed text-neutral-500">
                        {daily.claimed_today
                            ? 'Бонус на сегодня уже получен. Возвращайтесь завтра — серия продолжится.'
                            : 'Зайдите завтра, чтобы продолжить серию и получить больше юаней.'}
                    </p>
                    <p className="mt-3 font-sans text-[12px] uppercase tracking-[0.14em] text-[#e0cb96]">
                        следующий бонус · {formatYuan(daily.next_amount)}
                    </p>
                </div>

                <div className="panel p-5">
                    <div className="flex items-baseline justify-between gap-2">
                        <p className="mono-label">Достижения</p>
                        <span className="font-sans text-[12px] uppercase tracking-[0.14em] text-neutral-600">
                            {achievements.filter((row) => row.unlocked).length} / {achievements.length}
                        </span>
                    </div>

                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                        {achievements.map((row) => (
                            <div
                                key={row.key}
                                className={`flex items-start gap-3 rounded-xl border px-3 py-2.5 ${
                                    row.unlocked
                                        ? 'border-[#c9a961]/30 bg-[#c9a961]/[0.06]'
                                        : 'border-white/[0.06] bg-white/[0.02] opacity-70'
                                }`}
                            >
                                <span className="text-lg leading-none">{row.unlocked ? row.icon : '·'}</span>
                                <div className="min-w-0">
                                    <p className="text-xs text-white">{row.title}</p>
                                    <p className="mt-0.5 text-[12px] leading-relaxed text-neutral-500">
                                        {row.description}
                                    </p>
                                    {!row.unlocked && row.progress && row.progress.target > 1 && (
                                        <div className="mt-1.5">
                                            <div className="h-1 overflow-hidden rounded-full bg-white/[0.06]">
                                                <div
                                                    className="h-full rounded-full bg-[#c9a961]/70"
                                                    style={{ width: `${row.progress.percent}%` }}
                                                />
                                            </div>
                                            <p className="mt-0.5 font-sans text-[12px] text-neutral-600">
                                                {row.progress.current} / {row.progress.target}
                                            </p>
                                        </div>
                                    )}
                                    <p className="mt-1 font-sans text-[12px] uppercase tracking-[0.1em] text-[#e0cb96]">
                                        {row.unlocked ? 'получено' : `+ ${formatYuan(row.reward)}`}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
                <div className="panel p-5">
                    <p className="mono-label">Заказ дня</p>
                    {dailyOrder ? (
                        <>
                            <p className="mt-3 text-sm text-white">{dailyOrder.title}</p>
                            <p className="mt-2 text-xs leading-relaxed text-neutral-500">
                                Повышенная награда: {formatYuan(dailyOrder.reward)} +{' '}
                                {formatYuan(dailyOrder.bonus)} ({dailyOrder.bonus_percent}%).
                            </p>
                            {dailyOrder.owner && !dailyOrder.is_mine ? (
                                <span className="mt-4 block w-full rounded-full border border-white/[0.08] bg-white/[0.03] px-4 py-2 text-center font-sans text-[12px] uppercase tracking-[0.1em] text-neutral-500">
                                    выполняет {dailyOrder.owner}
                                </span>
                            ) : (
                                <Link href={`/orders/${dailyOrder.id}/build`} className="btn-primary mt-4 w-full px-4 py-2 text-xs">
                                    Открыть заказ
                                </Link>
                            )}
                        </>
                    ) : (
                        <p className="mt-3 text-xs text-neutral-500">Сегодня активных заказов нет.</p>
                    )}
                </div>

                <div className="panel p-5">
                    <p className="mono-label">Настройки</p>
                    <div className="mt-4 space-y-3">
                        <label className="flex items-center justify-between gap-3 text-xs text-neutral-300">
                            Звуки проверки
                            <input
                                type="checkbox"
                                className="h-6 w-6 shrink-0 accent-[#c9a961]"
                                aria-label="Звуки проверки"
                                checked={prefs.sound}
                                onChange={(event) => updatePrefs({ ...prefs, sound: event.target.checked })}
                            />
                        </label>
                        <label className="flex items-center justify-between gap-3 text-xs text-neutral-300">
                            Сложность проверки
                            <select
                                aria-label="Сложность проверки"
                                className="field-input min-h-[36px] max-w-[140px] py-1 text-xs"
                                value={prefs.difficulty}
                                onChange={(event) =>
                                    updatePrefs({ ...prefs, difficulty: event.target.value as Preferences['difficulty'] })
                                }
                            >
                                <option value="normal">Обычная</option>
                                <option value="hard">Сложная</option>
                            </select>
                        </label>
                        <div className="border-t border-white/[0.06] pt-3">
                            <p className="text-xs text-neutral-300">Push-уведомления</p>
                            {!push.enabled ? (
                                <p className="mt-1 text-[12px] leading-relaxed text-neutral-500">
                                    Не настроены на сервере: нужны VAPID-ключи и HTTPS.
                                </p>
                            ) : !pushSupported() ? (
                                <p className="mt-1 text-[12px] leading-relaxed text-neutral-500">
                                    Браузер не поддерживает push.
                                </p>
                            ) : (
                                <>
                                    <button
                                        type="button"
                                        onClick={togglePush}
                                        disabled={pushBusy}
                                        className="btn-ghost mt-2 w-full px-3 py-1.5 text-[12.5px]"
                                    >
                                        {pushBusy ? 'Ждём…' : pushOn ? 'Отключить push' : 'Включить push'}
                                    </button>
                                    {pushMessage && (
                                        <p className="mt-1 text-[12px] text-[#c98f87]">{pushMessage}</p>
                                    )}
                                </>
                            )}
                        </div>

                        <p className="text-[12px] leading-relaxed text-neutral-600">
                            Настройки хранятся в браузере. Сложная скорость — на 35% быстрее.
                        </p>
                    </div>
                </div>
            </section>

            <section className="mt-6 panel p-5">
                <div className="flex items-baseline justify-between gap-2">
                    <p className="mono-label">Навыки</p>
                    <span className="font-sans text-[12px] uppercase tracking-[0.14em] text-neutral-600">
                        пассивные бонусы
                    </span>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {skills.map((skill) => {
                        const maxed = skill.next_cost === null;
                        const affordable = !maxed && Number(user?.balance ?? 0) >= (skill.next_cost ?? 0);

                        return (
                            <div key={skill.key} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                                <div className="flex items-start justify-between gap-2">
                                    <p className="text-xs text-white">{skill.title}</p>
                                    <span className="font-sans text-[12px] text-neutral-500">
                                        {skill.level} / {skill.max}
                                    </span>
                                </div>
                                <p className="mt-1 text-[12px] leading-relaxed text-neutral-500">
                                    {skill.description}
                                </p>
                                <div className="mt-2 flex items-center gap-1">
                                    {Array.from({ length: skill.max }).map((_, index) => (
                                        <span
                                            key={index}
                                            className={`h-1.5 w-4 rounded-full ${index < skill.level ? 'bg-[#c9a961]' : 'bg-white/[0.08]'}`}
                                        />
                                    ))}
                                </div>
                                <button
                                    type="button"
                                    disabled={maxed || !affordable}
                                    onClick={() => router.post(`/skills/${skill.key}/upgrade`, {}, { preserveScroll: true })}
                                    className="btn-ghost mt-2 w-full px-3 py-1.5 text-[12px] disabled:opacity-40"
                                >
                                    {maxed ? 'Максимум' : `Улучшить · ${formatYuan(skill.next_cost ?? 0)}`}
                                </button>
                            </div>
                        );
                    })}
                </div>
            </section>

            <SkillCheckModal
                open={skillOpen}
                challenge={skillChallenge}
                title="Кормление"
                onClose={() => {
                    setSkillOpen(false);
                    setSkillChallenge(null);
                }}
                onResult={(_level, angle, challengeId) => {
                    setSkillOpen(false);
                    setSkillChallenge(null);
                    router.post('/pet/feed', { challenge: challengeId, angle }, { preserveScroll: true });
                }}
            />
        </GameLayout>
    );
}
