import { Head, router } from '@inertiajs/react';

interface BannedProps {
    name: string;
    reason: string | null;
    contact: { label: string; url: string };
}

export default function Banned({ name, reason, contact }: BannedProps) {
    return (
        <>
            <Head title="Аккаунт заблокирован" />

            <div className="flex min-h-screen items-center justify-center bg-ink-950 px-4 py-10">
                <div className="w-full max-w-lg rounded-2xl border border-[#c98f87]/25 bg-[#141414] p-8 text-center">
                    <span className="inline-block rounded-full border border-[#c98f87]/40 px-3 py-1 font-sans text-[12px] uppercase tracking-[0.18em] text-[#e0a8a2]">
                        доступ закрыт
                    </span>

                    <h1 className="mt-5 font-display text-3xl text-white">Аккаунт заблокирован</h1>

                    <p className="mt-3 text-sm leading-relaxed text-neutral-400">
                        {name}, доступ к бирже приостановлен. Это не ошибка входа — аккаунт
                        заблокирован администрацией.
                    </p>

                    <div className="mt-5 rounded-xl border border-white/[0.08] bg-white/[0.02] px-4 py-3 text-left">
                        <p className="font-sans text-[12px] uppercase tracking-[0.16em] text-neutral-600">
                            причина
                        </p>
                        <p className="mt-1 text-sm text-neutral-200">
                            {reason && reason.trim() !== '' ? reason : 'Причина не указана.'}
                        </p>
                    </div>

                    <p className="mt-4 text-xs leading-relaxed text-neutral-500">
                        Если вы считаете блокировку ошибкой, напишите в поддержку:{' '}
                        <a
                            href={contact.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#e0cb96] hover:underline"
                        >
                            {contact.label}
                        </a>
                    </p>

                    <div className="mt-6 flex flex-wrap justify-center gap-2">
                        <a
                            href={contact.url}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-primary px-4 py-2 text-xs"
                        >
                            Написать в поддержку
                        </a>
                        <button
                            type="button"
                            onClick={() => router.post('/logout')}
                            className="btn-ghost px-4 py-2 text-xs"
                        >
                            Выйти
                        </button>
                    </div>

                    <p className="mt-6 font-sans text-[12px] uppercase tracking-[0.18em] text-neutral-700">
                        SQLgochi · Биржа архитекторов
                    </p>
                </div>
            </div>
        </>
    );
}
