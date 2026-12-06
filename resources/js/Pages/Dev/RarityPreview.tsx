import { Head } from '@inertiajs/react';
import PetAvatar from '../../Components/Pet/PetAvatar';
import type { SkinLayer } from '../../Components/Pet/PetAvatar';
import { RARITY_LABELS } from '../../lib/rarity';
import type { Rarity } from '../../lib/rarity';

const TIERS: Rarity[] = ['common', 'rare', 'epic', 'legendary'];
const SIZES = [64, 128, 200];

const SLOT_SKINS: SkinLayer[] = [
    { id: 1, name: 'Шляпа', type: 'hat' },
    { id: 2, name: 'Очки', type: 'glasses' },
    { id: 3, name: 'Ошейник', type: 'collar' },
];

export default function RarityPreview() {
    return (
        <>
            <Head title="Rarity preview" />

            <div className="min-h-screen bg-[#0a0a0a] px-6 py-10 text-barber-text">
                <div className="mx-auto max-w-6xl">
                    <p className="mono-label text-signal">dev</p>
                    <h1 className="mt-1 font-display text-3xl">Rarity preview</h1>
                    <p className="mt-2 text-sm text-barber-muted">
                        Один питомец на каждый тир, три размера. Только локальная среда.
                    </p>

                    <div className="mt-8 space-y-6">
                        {TIERS.map((tier) => (
                            <section
                                key={tier}
                                className="panel p-4"
                                data-testid={`tier-${tier}`}
                                data-tier={tier}
                            >
                                <div className="mb-3 flex items-center justify-between">
                                    <span className="text-[12px] uppercase tracking-[0.18em] text-barber-muted">
                                        {tier} · {RARITY_LABELS[tier]}
                                    </span>
                                </div>

                                <div className="flex flex-wrap items-end gap-8">
                                    {SIZES.map((size) => (
                                        <div key={size} className="text-center">
                                            <div
                                                className="rounded-xl border border-barber-line bg-[#101010] p-3"
                                                data-size={size}
                                            >
                                                <PetAvatar
                                                    type="kitten"
                                                    rarity={tier}
                                                    size={size}
                                                />
                                            </div>
                                            <span className="mt-2 block text-[12px] text-neutral-500">
                                                {size} px
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        ))}

                        <section className="panel p-4" data-testid="slot-row">
                            <div className="mb-3 text-[12px] uppercase tracking-[0.18em] text-barber-muted">
                                слоты скинов поверх common
                            </div>
                            <div className="flex flex-wrap items-end gap-8">
                                {SLOT_SKINS.map((skin) => (
                                    <div key={skin.id} className="text-center">
                                        <div className="rounded-xl border border-barber-line bg-[#101010] p-3">
                                            <PetAvatar type="cat" skins={[skin]} size={128} />
                                        </div>
                                        <span className="mt-2 block text-[12px] text-neutral-500">
                                            {skin.name}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </div>
                </div>
            </div>
        </>
    );
}
