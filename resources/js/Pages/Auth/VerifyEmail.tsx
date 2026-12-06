import { Head, router, useForm } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import AuthLayout from '../../Layouts/AuthLayout';

interface VerifyEmailProps {
    status?: string | null;
    email?: string | null;
    localCode?: string | null;
    resendIn?: number;
}

export default function VerifyEmail({ status, email, localCode, resendIn = 0 }: VerifyEmailProps) {
    const { data, setData, post, processing, errors, reset } = useForm({ code: '' });
    const [cooldown, setCooldown] = useState(resendIn);
    const [resending, setResending] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (cooldown <= 0) {
            return;
        }

        const timer = window.setInterval(() => {
            setCooldown((current) => (current > 0 ? current - 1 : 0));
        }, 1000);

        return () => window.clearInterval(timer);
    }, [cooldown]);

    useEffect(() => {
        inputRef.current?.focus();
    }, []);

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        post('/email/verify-code', {
            preserveScroll: true,
            onError: () => inputRef.current?.focus(),
        });
    };

    const resend = () => {
        if (cooldown > 0 || resending) {
            return;
        }

        setResending(true);
        router.post('/email/resend-code', {}, {
            preserveScroll: true,
            onSuccess: () => {
                setCooldown(60);
                reset('code');
            },
            onFinish: () => setResending(false),
        });
    };

    return (
        <AuthLayout
            eyebrow="Подтверждение почты"
            title="Введите код доступа."
            subtitle={
                email
                    ? `Мы отправили шестизначный код на ${email}. Введите его, чтобы открыть биржу.`
                    : 'Мы отправили шестизначный код на вашу почту. Введите его, чтобы открыть биржу.'
            }
        >
            <Head title="Подтверждение почты" />

            {localCode && (
                <div
                    className="mb-5 rounded-xl border border-signal/40 bg-signal/[0.10] px-4 py-3"
                    data-testid="local-code"
                >
                    <p className="text-[12px] uppercase tracking-[0.18em] text-signal-soft">
                        Локальная разработка · код из письма
                    </p>
                    <p className="mt-1.5 font-display text-2xl tracking-[0.4em] text-signal">
                        {localCode}
                    </p>
                </div>
            )}

            {status === 'verification-link-sent' && (
                <div className="mb-5 rounded-xl border border-[#9caf8e]/25 bg-[#9caf8e]/[0.08] px-4 py-3 text-sm text-[#b3c4a6]">
                    Новый код отправлен на вашу почту.
                </div>
            )}

            {errors.code && (
                <div className="mb-5 rounded-xl border border-[#b57d76]/35 bg-[#b57d76]/[0.10] px-4 py-3 text-sm text-[#c98f87]">
                    {errors.code}
                </div>
            )}

            <form onSubmit={submit} className="space-y-5">
                <div>
                    <label htmlFor="code" className="field-label">
                        Шестизначный код
                    </label>
                    <input
                        id="code"
                        ref={inputRef}
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        value={data.code}
                        onChange={(event) =>
                            setData('code', event.target.value.replace(/\D/g, '').slice(0, 6))
                        }
                        className={`field-input text-center font-display text-2xl tracking-[0.5em] ${
                            errors.code ? 'border-[#b57d76]/60' : ''
                        }`}
                        placeholder="••••••"
                        aria-invalid={Boolean(errors.code)}
                    />
                    <p className="mt-2 text-[12.5px] text-barber-muted">
                        Код действует до запроса нового. Если письма нет — проверьте «Спам».
                    </p>
                </div>

                <button
                    type="submit"
                    disabled={processing || data.code.length !== 6}
                    className="btn-primary w-full py-3"
                >
                    {processing ? 'Проверяем…' : 'Подтвердить'}
                </button>
            </form>

            <div className="mt-5 flex flex-col items-center gap-2">
                <button
                    type="button"
                    onClick={resend}
                    disabled={cooldown > 0 || resending}
                    className="btn-ghost w-full py-2.5 text-xs"
                    data-testid="resend-code"
                >
                    {cooldown > 0
                        ? `Отправить код заново через ${cooldown} с`
                        : resending
                          ? 'Отправляем…'
                          : 'Отправить код заново'}
                </button>
            </div>

            <div className="mt-6 flex items-center justify-between gap-4 border-t border-barber-line pt-5">
                <span className="text-[12px] uppercase tracking-[0.18em] text-neutral-600">
                    Сессия подписана
                </span>
                <button
                    type="button"
                    onClick={() => router.post('/logout')}
                    className="text-xs font-medium text-barber-muted transition hover:text-barber-text"
                >
                    Выйти / другой аккаунт
                </button>
            </div>
        </AuthLayout>
    );
}
