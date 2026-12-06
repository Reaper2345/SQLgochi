import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import GameLayout from '../Layouts/GameLayout';
import PetAvatar, { type SkinLayer } from '../Components/Pet/PetAvatar';
import type { PetType } from '../types';
import { clampPercent, petVisuals } from '../lib/utils';

interface PetRow {
    id: number;
    name: string;
    type: PetType;
    hunger: number;
    happiness: number;
    level: number;
    experience: number;
    is_active: boolean;
    is_dead: boolean;
}

interface SkinRow extends SkinLayer {
    rarity: 'common' | 'rare' | 'epic';
    equipped: boolean;
}

interface MyPetsProps {
    pets: PetRow[];
    skins: SkinRow[];
    activePetId: number | null;
}

const rarityStyles: Record<string, string> = {
    common: 'border-neutral-400/25 bg-neutral-400/[0.07] text-neutral-300',
    rare: 'border-[#c9a961]/25 bg-[#c9a961]/[0.08] text-[#e0cb96]',
    epic: 'border-[#b8a9c9]/25 bg-[#b8a9c9]/[0.08] text-[#cfc3dd]',
};

export default function MyPets({ pets, skins, activePetId }: MyPetsProps) {
    const equippedSkins = skins.filter((skin) => skin.equipped);
    const [previewSkin, setPreviewSkin] = useState<SkinRow | null>(null);
    const previewPet = pets.find((pet) => pet.is_active) ?? pets[0] ?? null;

    const activate = (pet: PetRow) =>
        router.post(`/pets/${pet.id}/activate`, {}, { preserveScroll: true });

    const equip = (skin: SkinRow) =>
        router.post(`/pet/equip-skin/${skin.id}`, {}, { preserveScroll: true });

    return (
        <GameLayout
            title="Мои питомцы"
            eyebrow="Состав питомцев"
            subtitle="Переключайте активного питомца и наряжайте его. Активным может быть только один питомец."
            actions={
                <div className="flex items-center gap-2">
                    <Link href="/wheel" className="btn-ghost px-3 py-2 text-xs">
                        Колесо
                    </Link>
                    <Link href="/shop" className="btn-primary px-3 py-2 text-xs">
                        Магазин
                    </Link>
                </div>
            }
        >
            <Head title="Мои питомцы" />

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]">
                <section className="space-y-4">
                    {pets.length === 0 && (
                        <div className="panel px-6 py-16 text-center">
                            <h2 className="text-lg font-semibold text-white">Питомцев пока нет.</h2>
                            <p className="mx-auto mt-2 max-w-md text-sm text-neutral-500">
                                Выиграйте питомца в колесе фортуны — он появится здесь.
                            </p>
                        </div>
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                        {pets.map((pet) => (
                            <article
                                key={pet.id}
                                className={`panel p-5 ${
                                    pet.is_active ? 'border-[#c9a961]/30 shadow-glow' : ''
                                }`}
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <p className="mono-label">{petVisuals[pet.type]?.label ?? pet.type}</p>
                                        <h2 className="mt-1 text-base font-semibold text-white">
                                            {pet.name}
                                        </h2>
                                    </div>
                                    {pet.is_active ? (
                                        <span className="rounded-full border border-[#9caf8e]/25 bg-[#9caf8e]/[0.08] px-2 py-0.5 font-sans text-[12px] uppercase tracking-[0.12em] text-[#b3c4a6]">активен</span>
                                    ) : (
                                        <span className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-500">свободен</span>
                                    )}
                                </div>

                                <div className="mt-3 flex items-center justify-center py-2">
                                    <PetAvatar
                                        type={pet.type}
                                        skins={pet.is_active ? equippedSkins : []}
                                        size={92}
                                    />
                                </div>

                                <div className="mt-2 space-y-2">
                                    <div>
                                        <div className="mb-1 flex justify-between font-sans text-[12px] text-neutral-500">
                                            <span>сытость</span>
                                            <span>{clampPercent(pet.hunger)} / 100</span>
                                        </div>
                                        <div className="stat-bar">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-[#c9a961] to-[#9caf8e]"
                                                style={{ width: `${clampPercent(pet.hunger)}%` }}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <div className="mb-1 flex justify-between font-sans text-[12px] text-neutral-500">
                                            <span>настроение</span>
                                            <span>{clampPercent(pet.happiness)} / 100</span>
                                        </div>
                                        <div className="stat-bar">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-[#c9a961] to-[#8a7442]"
                                                style={{ width: `${clampPercent(pet.happiness)}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                                    <span className="font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">
                                        Lv. {pet.level} · {pet.experience} XP
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => activate(pet)}
                                        disabled={pet.is_active || pet.is_dead || pet.id === activePetId}
                                        className="btn-ghost px-3 py-1.5 text-[12.5px]"
                                    >
                                        {pet.is_active ? 'Активный' : 'Активировать'}
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                </section>

                <div className="space-y-5">
                    <section className="panel p-5">
                        <div className="flex items-center justify-between">
                            <p className="mono-label">Гардероб</p>
                            <span className="font-sans text-[12px] uppercase tracking-[0.14em] text-neutral-600">
                                {skins.length} в гардеробе
                            </span>
                        </div>

                        {previewSkin && previewPet && (
                            <div className="mt-3 flex items-center gap-4 rounded-xl border border-[#c9a961]/25 bg-[#c9a961]/[0.05] p-3">
                                <PetAvatar
                                    type={previewPet.type}
                                    skins={[
                                        ...equippedSkins.filter(
                                            (skin) => (skin.layer_type ?? skin.type) !== (previewSkin.layer_type ?? previewSkin.type),
                                        ),
                                        previewSkin,
                                    ]}
                                    size={84}
                                    level={previewPet.level}
                                />
                                <div className="min-w-0 flex-1">
                                    <p className="font-sans text-[12px] uppercase tracking-[0.14em] text-[#e0cb96]">
                                        предпросмотр
                                    </p>
                                    <p className="mt-1 truncate text-xs text-white">{previewSkin.name}</p>
                                    <div className="mt-2 flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                equip(previewSkin);
                                                setPreviewSkin(null);
                                            }}
                                            className="btn-primary px-3 py-1.5 text-[12px]"
                                        >
                                            Надеть
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setPreviewSkin(null)}
                                            className="btn-ghost px-3 py-1.5 text-[12px]"
                                        >
                                            Сбросить
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {skins.length === 0 ? (
                            <div className="mt-3">
                                <p className="text-xs leading-relaxed text-neutral-500">
                                    Скинов пока нет. Их можно выиграть на колесе фортуны.
                                </p>
                                <Link href="/wheel" className="btn-ghost mt-3 px-3 py-1.5 text-xs">
                                    К колесу
                                </Link>
                            </div>
                        ) : (
                            <ul className="mt-3 space-y-2">
                                {skins.map((skin) => (
                                    <li
                                        key={skin.id}
                                        onClick={() => setPreviewSkin(skin)}
                                        className="flex cursor-pointer items-center gap-3 rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2 transition hover:border-[#c9a961]/30"
                                    >
                                        <span
                                            className="h-7 w-7 shrink-0 rounded-lg border border-white/10"
                                            style={{ background: skin.accent }}
                                        />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-[13px] font-medium text-slate-200">
                                                {skin.name}
                                            </p>
                                            <p className="font-sans text-[12px] uppercase tracking-[0.1em] text-neutral-600">
                                                {skin.type} ·{' '}
                                                <span className={rarityStyles[skin.rarity]?.includes('violet') ? 'text-[#b8a9c9]' : 'text-neutral-500'}>
                                                    {skin.rarity}
                                                </span>
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                equip(skin);
                                            }}
                                            className={`px-2.5 py-1.5 text-[12px] ${
                                                skin.equipped ? 'btn-primary' : 'btn-ghost'
                                            }`}
                                        >
                                            {skin.equipped ? 'Снять' : 'Надеть'}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    <section className="panel p-5">
                        <p className="mono-label">Как это работает</p>
                        <p className="mt-3 text-xs leading-relaxed text-neutral-500">
                            Один скин на тип: шапка, очки или ошейник. Экипированный скин
                            отображается на активном питомце в дашборде, магазине и здесь.
                        </p>
                    </section>
                </div>
            </div>
        </GameLayout>
    );
}
