import { useEffect, useRef, useState } from 'react';
import { RULES_EFFECTIVE_DATE, RULES_SUMMARY } from '../lib/rules';

interface RulesDialogProps {
    open: boolean;
    onClose: () => void;
    onAccept: () => void;
}

const accentClass = {
    gold: 'border-[#c9a961]/30 bg-[#c9a961]/[0.06]',
    rose: 'border-[#b57d76]/30 bg-[#b57d76]/[0.06]',
    green: 'border-[#9caf8e]/30 bg-[#9caf8e]/[0.06]',
};

export default function RulesDialog({ open, onClose, onAccept }: RulesDialogProps) {
    const scrollRef = useRef<HTMLDivElement>(null);
    const [reachedEnd, setReachedEnd] = useState(false);
    const [accepted, setAccepted] = useState(false);

    useEffect(() => {
        if (!open) return;

        setAccepted(false);
        setReachedEnd(false);

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };

        document.addEventListener('keydown', onKeyDown);

        const timer = window.setTimeout(() => {
            const element = scrollRef.current;

            if (element !== null && element.scrollHeight <= element.clientHeight + 8) {
                setReachedEnd(true);
            }
        }, 80);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', onKeyDown);
            window.clearTimeout(timer);
        };
    }, [open, onClose]);

    if (!open) return null;

    const handleScroll = () => {
        const element = scrollRef.current;

        if (element === null) return;

        if (element.scrollHeight - element.scrollTop - element.clientHeight < 32) {
            setReachedEnd(true);
        }
    };

    return (
        <div
            className="fixed inset-0 z-[90] flex items-end justify-center bg-black/80 p-3 backdrop-blur-sm sm:items-center sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rules-dialog-title"
        >
            <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#121212] shadow-2xl">
                <div className="border-b border-white/[0.08] px-5 py-4 sm:px-6">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <p className="font-sans text-[11px] uppercase tracking-[0.22em] text-[#c9a961]">
                                Обязательно к ознакомлению
                            </p>
                            <h2 id="rules-dialog-title" className="mt-1 font-display text-xl text-white">
                                Правила биржи
                            </h2>
                            <p className="mt-1 text-[12px] text-neutral-500">
                                Редакция от {RULES_EFFECTIVE_DATE}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Закрыть правила"
                            className="rounded-lg border border-white/10 px-2.5 py-1.5 text-sm text-neutral-400 transition hover:border-white/20 hover:text-white"
                        >
                            ✕
                        </button>
                    </div>
                </div>

                <div
                    ref={scrollRef}
                    onScroll={handleScroll}
                    className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4 sm:px-6"
                >
                    {RULES_SUMMARY.map((rule, index) => (
                        <article
                            key={rule.title}
                            className={`rounded-xl border p-3.5 ${accentClass[rule.accent ?? 'gold']}`}
                        >
                            <div className="flex items-start gap-3">
                                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/10 bg-black/20 font-sans text-[11px] font-semibold text-white/70">
                                    {index + 1}
                                </span>
                                <div>
                                    <h3 className="text-[13px] font-semibold text-white">{rule.title}</h3>
                                    <p className="mt-1 text-[12.5px] leading-relaxed text-neutral-400">{rule.text}</p>
                                </div>
                            </div>
                        </article>
                    ))}

                    <p className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5 text-[12px] leading-relaxed text-neutral-500">
                        Играя на бирже, вы соглашаетесь с этими правилами и понимаете, что незнание правил не
                        освобождает от ответственности. Администрация может обновлять правила, публикуя новую
                        редакцию. <a href="/rules" target="_blank" rel="noreferrer" className="text-[#e0cb96] underline-offset-2 hover:underline">Полная редакция правил</a>.
                    </p>
                </div>

                <div className="border-t border-white/[0.08] px-5 py-4 sm:px-6">
                    {!reachedEnd && (
                        <p className="mb-2 text-center font-sans text-[11px] uppercase tracking-[0.14em] text-neutral-500">
                            Прокрутите правила до конца
                        </p>
                    )}

                    <label
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                            reachedEnd
                                ? 'border-[#c9a961]/25 bg-[#c9a961]/[0.05]'
                                : 'cursor-not-allowed border-white/[0.06] bg-white/[0.015] opacity-50'
                        }`}
                    >
                        <input
                            type="checkbox"
                            checked={accepted}
                            disabled={!reachedEnd}
                            onChange={(event) => setAccepted(event.target.checked)}
                            className="mt-0.5 h-4 w-4 shrink-0 accent-[#c9a961]"
                        />
                        <span className="text-[12.5px] leading-relaxed text-neutral-300">
                            Я прочитал(а) правила и обязуюсь их выполнять
                        </span>
                    </label>

                    <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-lg border border-white/10 px-4 py-2 text-xs text-neutral-400 transition hover:text-white"
                        >
                            Закрыть
                        </button>
                        <button
                            type="button"
                            disabled={!accepted}
                            onClick={() => {
                                onAccept();
                                onClose();
                            }}
                            className="rounded-lg border border-[#c9a961]/40 bg-[#c9a961]/[0.14] px-4 py-2 text-xs font-semibold text-[#e0cb96] transition hover:bg-[#c9a961]/[0.22] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Принять и продолжить
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
