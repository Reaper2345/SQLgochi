import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AuthLayout from '../../Layouts/AuthLayout';

interface ResetProps {
    token: string;
    email: string;
    status?: string | null;
}

export default function ResetPassword({ token, email, status }: ResetProps) {
    const { data, setData, post, processing, errors, reset } = useForm({
        token,
        email,
        password: '',
        password_confirmation: '',
    });

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        post('/reset-password', {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <AuthLayout
            eyebrow="Новый ключ доступа"
            title="Задайте новый пароль"
            subtitle="Придумайте пароль, который вы ещё не использовали на других сайтах."
        >
            <Head title="Новый пароль" />

            {status && (
                <div className="mb-5 rounded-xl border border-[#9caf8e]/20 bg-[#9caf8e]/[0.07] px-4 py-3 text-sm text-emerald-100">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-5">
                <div>
                    <label htmlFor="email" className="field-label">Почта</label>
                    <input
                        id="email"
                        type="email"
                        name="email"
                        value={data.email}
                        autoComplete="username"
                        readOnly
                        className="field-input opacity-70"
                    />
                    {errors.email && <p className="field-error">{errors.email}</p>}
                </div>

                <div>
                    <label htmlFor="password" className="field-label">Новый пароль</label>
                    <input
                        id="password"
                        type="password"
                        name="password"
                        value={data.password}
                        autoComplete="new-password"
                        autoFocus
                        required
                        onChange={(event) => setData('password', event.target.value)}
                        className={`field-input ${errors.password ? 'border-[#b57d76]/50' : ''}`}
                        placeholder="••••••••"
                    />
                    {errors.password && <p className="field-error">{errors.password}</p>}
                </div>

                <div>
                    <label htmlFor="password_confirmation" className="field-label">Повторите пароль</label>
                    <input
                        id="password_confirmation"
                        type="password"
                        name="password_confirmation"
                        value={data.password_confirmation}
                        autoComplete="new-password"
                        required
                        onChange={(event) => setData('password_confirmation', event.target.value)}
                        className="field-input"
                        placeholder="••••••••"
                    />
                </div>

                <button type="submit" disabled={processing} className="btn-primary w-full py-3">
                    {processing ? 'Сохраняем…' : 'Сохранить пароль'}
                </button>
            </form>

            <p className="mt-6 text-sm text-neutral-500">
                <Link href="/login" className="font-medium text-[#e0cb96] transition hover:text-cyan-100">
                    Вернуться ко входу
                </Link>
            </p>
        </AuthLayout>
    );
}
