import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AuthLayout from '../../Layouts/AuthLayout';

interface LoginProps {
    status?: string | null;
}

export default function Login({ status }: LoginProps) {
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
            eyebrow="Secure terminal"
            title="Welcome back, architect."
            subtitle="Your companion is waiting. Sign in to take new orders, protect your schema and keep the exchange running."
        >
            <Head title="Sign in" />

            {status && (
                <div className="mb-5 rounded-xl border border-emerald-300/20 bg-emerald-300/[0.07] px-4 py-3 text-sm text-emerald-100">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-5">
                <div>
                    <label htmlFor="email" className="field-label">
                        Email address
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
                        className={`field-input ${errors.email ? 'border-rose-400/50' : ''}`}
                        placeholder="architect@example.com"
                    />
                    {errors.email && <p className="field-error">{errors.email}</p>}
                </div>

                <div>
                    <label htmlFor="password" className="field-label">
                        Password
                    </label>
                    <input
                        id="password"
                        type="password"
                        name="password"
                        value={data.password}
                        autoComplete="current-password"
                        required
                        onChange={(event) => setData('password', event.target.value)}
                        className={`field-input ${errors.password ? 'border-rose-400/50' : ''}`}
                        placeholder="••••••••"
                    />
                    {errors.password && <p className="field-error">{errors.password}</p>}
                </div>

                <div className="flex items-center justify-between gap-4">
                    <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-400">
                        <input
                            type="checkbox"
                            name="remember"
                            checked={data.remember}
                            onChange={(event) => setData('remember', event.target.checked)}
                            className="h-4 w-4 rounded border-white/15 bg-ink-950 accent-cyan-300"
                        />
                        Remember this terminal
                    </label>
                    <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-600">
                        encrypted
                    </span>
                </div>

                <button
                    type="submit"
                    disabled={processing}
                    className="btn-primary w-full py-3"
                >
                    {processing ? 'Opening terminal…' : 'Enter the exchange'}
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

            <p className="mt-6 text-sm text-slate-500">
                New to the exchange?{' '}
                <Link
                    href="/register"
                    className="font-medium text-cyan-200 transition hover:text-cyan-100"
                >
                    Create an architect account
                </Link>
            </p>

            <div className="mt-7 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 font-mono text-[10px] leading-relaxed text-slate-500">
                <span className="text-slate-600">demo_access</span> // admin@example.com : password
            </div>
        </AuthLayout>
    );
}
