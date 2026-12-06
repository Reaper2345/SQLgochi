import { useEffect, useState } from 'react';
import { Link } from '@inertiajs/react';

interface Step {
    title: string;
    text: string;
    link?: { href: string; label: string };
}

const STEPS: Step[] = [
    {
        title: 'Питомец и заказы',
        text: 'Кормите питомца, следите за сытостью и настроением. Опыт капает за каждый сданный заказ.',
    },
    {
        title: 'Доска заказов',
        text: 'Выбирайте заказы по сложности: лёгкие платят меньше, сложные — больше. Заказ дня даёт бонус.',
        link: { href: '/orders', label: 'Открыть заказы' },
    },
    {
        title: 'Схема и терминал',
        text: 'В конструкторе соберите ER-схему из блоков брифа, затем проверьте себя SQL-запросами в терминале.',
        link: { href: '/orders', label: 'К заказам' },
    },
    {
        title: 'Колесо и аукцион',
        text: 'Крутите колесо за юани и торгуйте питомцами и скинами. Pity гарантирует приз после серии неудач.',
        link: { href: '/wheel', label: 'К колесу' },
    },
    {
        title: 'Навыки и достижения',
        text: 'Прокачивайте навыки за юани: бонус к наградам, опыт, скидки и удача. Достижения платят сверху.',
    },
];

export const ONBOARDING_KEY = 'sqlgochi:onboarding-v1';

export default function OnboardingTour({ forceOpen = false }: { forceOpen?: boolean }) {
    const [open, setOpen] = useState(false);
    const [step, setStep] = useState(0);

    useEffect(() => {
        if (forceOpen) {
            setOpen(true);
            setStep(0);

            return;
        }

        try {
            if (localStorage.getItem(ONBOARDING_KEY) === null) {
                setOpen(true);
            }
        } catch {
            // localStorage недоступен — просто не показываем тур.
        }
    }, [forceOpen]);

    useEffect(() => {
        if (!open) return;

        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') close();
        };

        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    });

    const close = () => {
        setOpen(false);

        try {
            localStorage.setItem(ONBOARDING_KEY, 'done');
        } catch {
            // ignore
        }
    };

    if (!open) return null;

    const current = STEPS[step];
    const last = step === STEPS.length - 1;

    return (
        <div className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md sm:inset-x-auto sm:right-6 sm:bottom-6">
            <div className="panel border-[#c9a961]/25 p-5 shadow-2xl" role="dialog" aria-modal="false" aria-label="Знакомство с игрой">
                <div className="flex items-center justify-between">
                    <p className="font-sans text-[12px] uppercase tracking-[0.16em] text-[#c9a961]">
                        знакомство · {step + 1} / {STEPS.length}
                    </p>
                    <button
                        type="button"
                        onClick={close}
                        className="rounded px-2 py-1.5 font-sans text-[12px] text-neutral-500 hover:bg-white/[0.04] hover:text-neutral-300"
                        aria-label="Закрыть знакомство"
                    >
                        пропустить
                    </button>
                </div>

                <h2 className="mt-2 text-base font-semibold text-white">{current.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-neutral-400">{current.text}</p>

                {current.link && (
                    <Link href={current.link.href} className="mt-2 inline-block font-sans text-[12px] text-[#e0cb96] hover:underline">
                        {current.link.label} →
                    </Link>
                )}

                <div className="mt-4 flex items-center justify-between gap-3">
                    <div className="flex gap-1">
                        {STEPS.map((_, index) => (
                            <span
                                key={index}
                                className={`h-1.5 w-4 rounded-full ${index === step ? 'bg-[#c9a961]' : 'bg-white/[0.1]'}`}
                            />
                        ))}
                    </div>
                    <div className="flex gap-2">
                        {step > 0 && (
                            <button type="button" onClick={() => setStep(step - 1)} className="btn-ghost px-3 py-1.5 text-[12.5px]">
                                Назад
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => (last ? close() : setStep(step + 1))}
                            className="btn-primary px-3 py-1.5 text-[12.5px]"
                        >
                            {last ? 'Начать играть' : 'Далее'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
