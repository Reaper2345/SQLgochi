import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AuthLayout from '../../Layouts/AuthLayout';

interface LoginProps {
    status?: string | null;
    demo?: { email: string; password: string } | null;
}

export default function Login({ status, demo }: LoginProps) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        post('/login', {
            onFinish: () => reset('password'),
        });
    };

    return (
        <AuthLayout
            eyebrow="Защищённый терминал"
            title="С возвращением, архитектор."
            subtitle="Питомец ждёт. Войдите, чтобы брать заказы, защищать схему и поддерживать биржу."
        >
            <Head title="Вход" />

            {status && (
                <div className="mb-5 rounded-xl border border-[#9caf8e]/20 bg-[#9caf8e]/[0.07] px-4 py-3 text-sm text-emerald-100">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-5">
                <div>
                    <label htmlFor="email" className="field-label">
                        Почта
                    </label>
                    <input
                        id="email"
                        type="email"
                        name="email"
                        value={data.email}
                        autoComplete="username"
                        autoFocus
                        required
                        onChange={(event) => setData('email', event.target.value)}
                        className={`field-input ${errors.email ? 'border-[#b57d76]/50' : ''}`}
                        placeholder="architect@example.com"
                    />
                    {errors.email && <p className="field-error">{errors.email}</p>}
                </div>

                <div>
                    <label htmlFor="password" className="field-label">
                        Пароль
                    </label>
                    <input
                        id="password"
                        type="password"
                        name="password"
                        value={data.password}
                        autoComplete="current-password"
                        required
                        onChange={(event) => setData('password', event.target.value)}
                        className={`field-input ${errors.password ? 'border-[#b57d76]/50' : ''}`}
                        placeholder="••••••••"
                    />
                    {errors.password && <p className="field-error">{errors.password}</p>}
                </div>

                <div className="flex items-center justify-between gap-4">
                    <label className="flex cursor-pointer items-center gap-2.5 text-xs text-neutral-400">
                        <input
                            type="checkbox"
                            name="remember"
                            checked={data.remember}
                            onChange={(event) => setData('remember', event.target.checked)}
                            className="h-4 w-4 rounded border-white/15 bg-ink-950 accent-[#c9a961]"
                        />
                        Запомнить терминал
                    </label>
                    <Link
                        href="/forgot-password"
                        className="font-sans text-[12px] uppercase tracking-[0.16em] text-neutral-500 transition hover:text-[#e0cb96]"
                    >
                        забыли пароль?
                    </Link>
                </div>

                <button
                    type="submit"
                    disabled={processing}
                    className="btn-primary w-full py-3"
                >
                    {processing ? 'Открываем терминал…' : 'Войти на биржу'}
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
                </button>
            </form>

            <p className="mt-6 text-sm text-neutral-500">
                Впервые на бирже?{' '}
                <Link
                    href="/register"
                    className="font-medium text-[#e0cb96] transition hover:text-cyan-100"
                >
                    Создать аккаунт архитектора
                </Link>
            </p>

            {demo && (
                <div className="mt-7 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 font-sans text-[12px] leading-relaxed text-neutral-500">
                    <span className="text-neutral-600">демо-доступ</span> // {demo.email} : {demo.password}
                </div>
            )}
        </AuthLayout>
    );
}
