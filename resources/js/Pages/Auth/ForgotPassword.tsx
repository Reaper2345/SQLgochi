import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AuthLayout from '../../Layouts/AuthLayout';

export default function ForgotPassword({ status }: { status?: string | null }) {
    const { data, setData, post, processing, errors } = useForm({ email: '' });

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        post('/forgot-password');
    };

    return (
        <AuthLayout
            eyebrow="Восстановление доступа"
            title="Забыли пароль?"
            subtitle="Укажите почту аккаунта — пришлём ссылку для сброса. Ссылка действует 60 минут."
        >
            <Head title="Сброс пароля" />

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
                        autoFocus
                        required
                        onChange={(event) => setData('email', event.target.value)}
                        className={`field-input ${errors.email ? 'border-[#b57d76]/50' : ''}`}
                        placeholder="architect@example.com"
                    />
                    {errors.email && <p className="field-error">{errors.email}</p>}
                </div>

                <button type="submit" disabled={processing} className="btn-primary w-full py-3">
                    {processing ? 'Отправляем…' : 'Отправить ссылку'}
                </button>
            </form>

            <p className="mt-6 text-sm text-neutral-500">
                Вспомнили пароль?{' '}
                <Link href="/login" className="font-medium text-[#e0cb96] transition hover:text-cyan-100">
                    Вернуться ко входу
                </Link>
            </p>
        </AuthLayout>
    );
}
