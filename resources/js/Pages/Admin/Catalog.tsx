import { Head, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import CatalogTable from '../../Components/Admin/CatalogTable';
import NumericInput, { sanitizeNumericInput } from '../../Components/NumericInput';
import type { CatalogColumn } from '../../Components/Admin/CatalogTable';
import GameLayout from '../../Layouts/GameLayout';
import { RARITY_BADGE_CLASSES, rarityOf } from '../../lib/rarity';
import { rarityLabel } from '../../lib/translations';

interface SpeciesRow {
    id: number;
    slug: string;
    name: string;
    rarity: string;
    description: string | null;
    sprite_type: string;
    sort_order: number;
    is_active: boolean;
}

interface SkinRow {
    id: number;
    name: string;
    type: string;
    rarity: string;
    svg_content: string | null;
}

interface PrizeRow {
    id: number;
    wheel_slug: string;
    prize_type: string;
    prize_id: number | null;
    amount: number | null;
    weight: number;
    is_active: boolean;
}

interface CatalogProps {
    species: SpeciesRow[];
    skins: SkinRow[];
    prizes: PrizeRow[];
    rarities: string[];
    slots: string[];
    wheels: string[];
    spriteTypes: Array<{ value: string; label: string }>;
}

type Tab = 'species' | 'skins' | 'prizes';

const rarityBadge = (rarity: string) => (
    <span
        className={`rounded-full border px-2 py-0.5 text-[12px] uppercase tracking-[0.12em] ${RARITY_BADGE_CLASSES[rarityOf(rarity)]}`}
    >
        {rarityLabel(rarity)}
    </span>
);

export default function Catalog({ species, skins, prizes, rarities, slots, wheels, spriteTypes }: CatalogProps) {
    const [tab, setTab] = useState<Tab>('species');
    const [editing, setEditing] = useState<SpeciesRow | SkinRow | null>(null);
    const [creating, setCreating] = useState(false);
    const [form, setForm] = useState<Record<string, string>>({});
    const page = usePage<{ flash?: { success?: string | null; error?: string | null }; errors?: Record<string, string> }>();
    const flash = page.props.flash ?? {};
    const errors = page.props.errors ?? {};

    // Minimal focus trap: Esc closes, Tab cycles inside the overlay.
    useEffect(() => {
        if (!editing && !creating) return;

        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setEditing(null);
                setCreating(false);
                return;
            }

            if (event.key !== 'Tab') return;

            const modal = document.querySelector<HTMLElement>('[data-modal="catalog"]');
            const nodes = modal
                ? [...modal.querySelectorAll<HTMLElement>('button, input, select, textarea')].filter((el) => !el.hasAttribute('disabled'))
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
    }, [editing, creating]);

    const openSpecies = (row?: SpeciesRow) => {
        setCreating(!row);
        setEditing(row ?? null);
        setForm({
            slug: row?.slug ?? '',
            name: row?.name ?? '',
            rarity: row?.rarity ?? 'common',
            description: row?.description ?? '',
            sprite_type: row?.sprite_type ?? 'kitten',
            sort_order: String(row?.sort_order ?? 0),
            is_active: row?.is_active ? '1' : '0',
        });
    };

    const openSkin = (row?: SkinRow) => {
        setCreating(!row);
        setEditing(row ?? null);
        setForm({
            name: row?.name ?? '',
            type: row?.type ?? 'hat',
            rarity: row?.rarity ?? 'common',
            svg_content: row?.svg_content ?? '',
        });
    };

    const submitSpecies = () => {
        const payload = { ...form, is_active: form.is_active === '1' };
        const editingSpecies = editing as SpeciesRow | null;

        if (editingSpecies) {
            router.patch(`/admin/catalog/species/${editingSpecies.id}`, payload, { preserveScroll: true, onSuccess: () => { setEditing(null); setCreating(false); } });
        } else {
            router.post('/admin/catalog/species', payload, { preserveScroll: true, onSuccess: () => { setEditing(null); setCreating(false); } });
        }
    };

    const submitSkin = () => {
        const editingSkin = editing as SkinRow | null;

        if (editingSkin) {
            router.patch(`/admin/catalog/skins/${editingSkin.id}`, form, { preserveScroll: true, onSuccess: () => { setEditing(null); setCreating(false); } });
        } else {
            router.post('/admin/catalog/skins', form, { preserveScroll: true, onSuccess: () => { setEditing(null); setCreating(false); } });
        }
    };

    const speciesColumns: CatalogColumn<SpeciesRow>[] = [
        { key: 'name', label: 'Имя' },
        { key: 'slug', label: 'slug', className: 'text-neutral-400' },
        { key: 'rarity', label: 'Редкость', render: (row) => rarityBadge(row.rarity) },
        { key: 'sprite_type', label: 'Спрайт' },
        { key: 'sort_order', label: 'Порядок' },
        { key: 'is_active', label: 'Активен', render: (row) => (row.is_active ? 'да' : 'нет') },
    ];

    const skinColumns: CatalogColumn<SkinRow>[] = [
        { key: 'name', label: 'Название' },
        { key: 'type', label: 'Слот' },
        { key: 'rarity', label: 'Редкость', render: (row) => rarityBadge(row.rarity) },
        { key: 'svg_content', label: 'SVG', render: (row) => (row.svg_content ? 'есть' : '—') },
    ];

    const prizeColumns: CatalogColumn<PrizeRow>[] = [
        { key: 'wheel_slug', label: 'Колесо' },
        { key: 'prize_type', label: 'Тип' },
        { key: 'prize_id', label: 'ID' },
        { key: 'amount', label: 'Кол-во' },
        {
            key: 'weight',
            label: 'Вес',
            render: (row) => (
                <input
                    defaultValue={row.weight}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    min={0}
                    className="field-input h-8 w-20 text-xs"
                    onInput={(event) => {
                        event.currentTarget.value = sanitizeNumericInput(event.currentTarget.value);
                    }}
                    onBlur={(event) => {
                        const weight = Number(event.target.value);
                        if (weight !== row.weight) {
                            router.patch(`/admin/catalog/prizes/${row.id}`, { weight }, { preserveScroll: true });
                        }
                    }}
                />
            ),
        },
        {
            key: 'is_active',
            label: 'Активен',
            render: (row) => (
                <button
                    type="button"
                    onClick={() => router.patch(`/admin/catalog/prizes/${row.id}`, { is_active: !row.is_active }, { preserveScroll: true })}
                    className="text-[12.5px] text-signal hover:underline"
                >
                    {row.is_active ? 'да' : 'нет'}
                </button>
            ),
        },
    ];

    return (
        <GameLayout title="Каталог" eyebrow="Админ" subtitle="Питомцы, скины и призы колёс.">
            <Head title="Каталог · админ" />

            {flash.success && (
                <div className="mb-5 rounded-xl border border-signal/30 bg-signal/[0.08] px-4 py-3 text-sm text-signal">
                    {flash.success}
                </div>
            )}
            {flash.error && (
                <div className="mb-5 rounded-xl border border-[#b57d76]/35 bg-[#b57d76]/[0.10] px-4 py-3 text-sm text-[#c98f87]">
                    {flash.error}
                </div>
            )}

            <div className="mb-5 flex flex-wrap gap-2">
                {(['species', 'skins', 'prizes'] as Tab[]).map((item) => (
                    <button
                        key={item}
                        type="button"
                        onClick={() => setTab(item)}
                        className={`rounded-full border px-4 py-2 text-xs uppercase tracking-[0.12em] ${
                            tab === item
                                ? 'border-signal/40 bg-signal/[0.10] text-signal'
                                : 'border-barber-line text-barber-muted'
                        }`}
                        data-testid={`tab-${item}`}
                    >
                        {item === 'species' ? 'Питомцы' : item === 'skins' ? 'Скины' : 'Призы'}
                    </button>
                ))}

                <div className="ml-auto">
                    <button
                        type="button"
                        onClick={() => (tab === 'species' ? openSpecies() : tab === 'skins' ? openSkin() : setForm({}))}
                        className="btn-primary px-4 py-2 text-xs"
                    >
                        Добавить
                    </button>
                </div>
            </div>

            {tab === 'species' && (
                <CatalogTable
                    columns={speciesColumns}
                    rows={species}
                    rowKey={(row) => row.id}
                    onEdit={(row) => openSpecies(row)}
                    onDelete={(row) => router.delete(`/admin/catalog/species/${row.id}`, { preserveScroll: true })}
                />
            )}

            {tab === 'skins' && (
                <CatalogTable
                    columns={skinColumns}
                    rows={skins}
                    rowKey={(row) => row.id}
                    onEdit={(row) => openSkin(row)}
                    onDelete={(row) => router.delete(`/admin/catalog/skins/${row.id}`, { preserveScroll: true })}
                />
            )}

            {tab === 'prizes' && (
                <>
                    <form
                        className="panel mb-4 flex flex-wrap items-end gap-2 p-4"
                        onSubmit={(event) => {
                            event.preventDefault();
                            router.post('/admin/catalog/prizes', {
                                wheel_slug: form.wheel_slug ?? 'skins',
                                prize_type: form.prize_type ?? 'skin',
                                prize_id: form.prize_id ?? null,
                                amount: form.amount ?? null,
                                weight: Number(form.weight ?? 10),
                            }, { preserveScroll: true });
                        }}
                    >
                        <select className="field-input h-9 w-32 text-xs" value={form.wheel_slug ?? 'skins'} onChange={(e) => setForm({ ...form, wheel_slug: e.target.value })}>
                            {wheels.map((wheel) => <option key={wheel} value={wheel}>{wheel}</option>)}
                        </select>
                        <select className="field-input h-9 w-32 text-xs" value={form.prize_type ?? 'skin'} onChange={(e) => setForm({ ...form, prize_type: e.target.value })}>
                            {['pet', 'skin', 'currency', 'food'].map((type) => <option key={type} value={type}>{type}</option>)}
                        </select>
                        <NumericInput className="field-input h-9 w-24 text-xs" placeholder="prize_id" value={form.prize_id ?? ''} onValueChange={(value) => setForm({ ...form, prize_id: value })} />
                        <NumericInput className="field-input h-9 w-24 text-xs" placeholder="amount" value={form.amount ?? ''} onValueChange={(value) => setForm({ ...form, amount: value })} />
                        <NumericInput className="field-input h-9 w-24 text-xs" placeholder="weight" value={form.weight ?? '10'} onValueChange={(value) => setForm({ ...form, weight: value })} />
                        <button type="submit" className="btn-primary px-4 py-2 text-xs">Добавить приз</button>
                    </form>

                    <CatalogTable
                        columns={prizeColumns}
                        rows={prizes}
                        rowKey={(row) => row.id}
                        onDelete={(row) => router.delete(`/admin/catalog/prizes/${row.id}`, { preserveScroll: true })}
                    />
                </>
            )}

            {(editing || creating) && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" data-modal="catalog" role="dialog" aria-modal="true">
                    <div className="panel w-full max-w-md p-5">
                        <h2 className="font-display text-xl text-barber-text">
                            {(creating ? tab === 'species' : Boolean(editing && 'slug' in (editing as SpeciesRow))) ? 'Питомец' : 'Скин'}
                        </h2>

                        <div className="mt-4 space-y-3">
                            {(creating ? tab === 'species' : Boolean(editing && 'slug' in (editing as SpeciesRow))) ? (
                                <>
                                    <input className="field-input text-sm" placeholder="slug" value={form.slug ?? ''} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
                                    <input className="field-input text-sm" placeholder="Имя" value={form.name ?? ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                                    <select className="field-input text-sm" value={form.rarity} onChange={(e) => setForm({ ...form, rarity: e.target.value })}>
                                        {rarities.map((rarity) => <option key={rarity} value={rarity}>{rarity}</option>)}
                                    </select>
                                    <select className="field-input text-sm" value={form.sprite_type ?? 'kitten'} onChange={(e) => setForm({ ...form, sprite_type: e.target.value })}>
                                        {spriteTypes.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                                    </select>
                                    <input className="field-input text-sm" placeholder="Описание" value={form.description ?? ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                                    <NumericInput className="field-input text-sm" placeholder="sort_order" value={form.sort_order ?? '0'} onValueChange={(value) => setForm({ ...form, sort_order: value })} />
                                    <label className="flex items-center gap-2 text-xs text-barber-muted">
                                        <input type="checkbox" checked={form.is_active === '1'} onChange={(e) => setForm({ ...form, is_active: e.target.checked ? '1' : '0' })} />
                                        Активен
                                    </label>
                                </>
                            ) : (
                                <>
                                    <input className="field-input text-sm" placeholder="Название" value={form.name ?? ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                                    <select className="field-input text-sm" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                                        {slots.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
                                    </select>
                                    <select className="field-input text-sm" value={form.rarity} onChange={(e) => setForm({ ...form, rarity: e.target.value })}>
                                        {rarities.map((rarity) => <option key={rarity} value={rarity}>{rarity}</option>)}
                                    </select>
                                    <textarea className="field-input h-32 text-xs" placeholder="svg_layer" value={form.svg_content ?? ''} onChange={(e) => setForm({ ...form, svg_content: e.target.value })} />
                                </>
                            )}
                        </div>

                        {Object.keys(errors).length > 0 && (
                            <ul className="mt-4 space-y-1 rounded-lg border border-[#b57d76]/35 bg-[#b57d76]/[0.10] px-3 py-2 text-[12.5px] text-[#c98f87]">
                                {Object.entries(errors).map(([field, message]) => (
                                    <li key={field}>{message}</li>
                                ))}
                            </ul>
                        )}

                        <div className="mt-5 flex justify-end gap-2">
                            <button type="button" onClick={() => { setEditing(null); setCreating(false); }} className="btn-ghost px-4 py-2 text-xs">Отмена</button>
                            <button
                                type="button"
                                onClick={() => ((creating ? tab === 'species' : Boolean(editing && 'slug' in (editing as SpeciesRow))) ? submitSpecies() : submitSkin())}
                                className="btn-primary px-4 py-2 text-xs"
                            >
                                Сохранить
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </GameLayout>
    );
}
