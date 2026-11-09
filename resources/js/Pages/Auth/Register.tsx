import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AuthLayout from '../../Layouts/AuthLayout';

export default function Register() {
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        post('/register', {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <AuthLayout
            eyebrow="New architect"
            title="Build your first habitat."
            subtitle="Create an account, receive a companion and start turning database blueprints into Yuan."
        >
            <Head title="Create account" />

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label htmlFor="name" className="field-label">
                        Architect name
                    </label>
                    <input
                        id="name"
                        type="text"
                        name="name"
                        value={data.name}
                        autoComplete="name"
                        autoFocus
                        required
                        onChange={(event) => setData('name', event.target.value)}
                        className={`field-input ${errors.name ? 'border-rose-400/50' : ''}`}
                        placeholder="Ada Lovelace"
                    />
                    {errors.name && <p className="field-error">{errors.name}</p>}
                </div>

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
                        autoComplete="new-password"
                        required
                        onChange={(event) => setData('password', event.target.value)}
                        className={`field-input ${errors.password ? 'border-rose-400/50' : ''}`}
                        placeholder="At least 8 characters"
                    />
                    {errors.password && <p className="field-error">{errors.password}</p>}
                </div>

                <div>
                    <label htmlFor="password_confirmation" className="field-label">
                        Confirm password
                    </label>
                    <input
                        id="password_confirmation"
                        type="password"
                        name="password_confirmation"
                        value={data.password_confirmation}
                        autoComplete="new-password"
                        required
                        onChange={(event) =>
                            setData('password_confirmation', event.target.value)
                        }
                        className={`field-input ${
                            errors.password_confirmation ? 'border-rose-400/50' : ''
                        }`}
                        placeholder="Repeat your password"
                    />
                    {errors.password_confirmation && (
                        <p className="field-error">{errors.password_confirmation}</p>
                    )}
                </div>

                <button
                    type="submit"
                    disabled={processing}
                    className="btn-primary w-full py-3"
                >
                    {processing ? 'Creating habitat…' : 'Create account'}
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
                        <path d="M12 5v14M5 12h14" />
                    </svg>
                </button>
            </form>

            <p className="mt-6 text-sm text-slate-500">
                Already registered?{' '}
                <Link
                    href="/login"
                    className="font-medium text-cyan-200 transition hover:text-cyan-100"
                >
                    Sign in to your terminal
                </Link>
            </p>

            <p className="mt-6 border-t border-white/[0.06] pt-5 text-[11px] leading-relaxed text-slate-600">
                Every new architect starts with ¥1,000.00 and a companion that depends on
                them. Feed it, train it, and never let hunger reach zero.
            </p>
        </AuthLayout>
    );
}
