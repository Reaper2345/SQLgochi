import { Head, Link, useForm } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import RulesDialog from '../../Components/RulesDialog';
import type { FormEvent } from 'react';
import AuthLayout from '../../Layouts/AuthLayout';

const ALLOWED_DOMAINS = ['mail.ru', 'inbox.ru'];
const DOMAIN_HINT = 'Только почта @mail.ru или @inbox.ru';

function hasAllowedDomain(email: string): boolean {
    const domain = email.split('@')[1]?.toLowerCase().trim() ?? '';

    return ALLOWED_DOMAINS.includes(domain);
}

export default function Register() {
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        rules_accepted: false,
    });

    const [clientError, setClientError] = useState<string | null>(null);
    const [rulesError, setRulesError] = useState<string | null>(null);
    const [rulesOpen, setRulesOpen] = useState(false);
    const [rulesAccepted, setRulesAccepted] = useState(false);

    useEffect(() => {
        if (!rulesAccepted) {
            setRulesOpen(true);
        }
    }, []);

    const emailTouched = data.email.includes('@');
    const emailLooksWrong = emailTouched && !hasAllowedDomain(data.email);

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!hasAllowedDomain(data.email)) {
            setClientError('Регистрация доступна только с почтой @mail.ru или @inbox.ru.');

            return;
        }

        if (!rulesAccepted) {
            setRulesError('Сначала прочитайте правила и подтвердите согласие.');
            setRulesOpen(true);

            return;
        }

        setClientError(null);
        setRulesError(null);

        post('/register', {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    const emailError = clientError ?? errors.email;

    return (
        <AuthLayout
            eyebrow="Новый архитектор"
            title="Соберите первый дом."
            subtitle="Создайте аккаунт, получите питомца и начните превращать схемы баз данных в юани."
        >
            <Head title="Регистрация" />

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label htmlFor="name" className="field-label">
                        Имя архитектора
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
                        className={`field-input ${errors.name ? 'border-[#b57d76]/50' : ''}`}
                        placeholder="Ада Лавлейс"
                    />
                    {errors.name && <p className="field-error">{errors.name}</p>}
                </div>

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
                        required
                        onChange={(event) => {
                            setData('email', event.target.value);
                            setClientError(null);
                        }}
                        className={`field-input ${emailError ? 'border-[#b57d76]/50' : ''}`}
                        placeholder="architect@mail.ru"
                        aria-describedby="email-domain-hint"
                    />
                    <p
                        id="email-domain-hint"
                        className={`mt-2 text-[12.5px] ${emailLooksWrong ? 'text-[#c98f87]' : 'text-barber-muted'}`}
                    >
                        {DOMAIN_HINT}
                    </p>
                    {emailError && <p className="field-error">{emailError}</p>}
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
                        autoComplete="new-password"
                        required
                        onChange={(event) => setData('password', event.target.value)}
                        className={`field-input ${errors.password ? 'border-[#b57d76]/50' : ''}`}
                        placeholder="Минимум 8 символов"
                    />
                    {errors.password && <p className="field-error">{errors.password}</p>}
                </div>

                <div>
                    <label htmlFor="password_confirmation" className="field-label">
                        Повторите пароль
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
                            errors.password_confirmation ? 'border-[#b57d76]/50' : ''
                        }`}
                        placeholder="Ещё раз пароль"
                    />
                    {errors.password_confirmation && (
                        <p className="field-error">{errors.password_confirmation}</p>
                    )}
                </div>

                <div className={`rounded-xl border p-3.5 ${rulesAccepted ? 'border-[#9caf8e]/30 bg-[#9caf8e]/[0.06]' : 'border-[#c9a961]/25 bg-[#c9a961]/[0.05]'}`}>
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <p className="font-sans text-[11px] uppercase tracking-[0.16em] text-neutral-400">
                                Правила биржи
                            </p>
                            <p className={`mt-1 text-[12.5px] ${rulesAccepted ? 'text-[#b3c4a6]' : 'text-neutral-400'}`}>
                                {rulesAccepted
                                    ? 'Правила прочитаны и приняты.'
                                    : 'Чтобы создать аккаунт, прочитайте правила и подтвердите согласие.'}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setRulesOpen(true)}
                            className="shrink-0 rounded-lg border border-[#c9a961]/30 bg-[#c9a961]/[0.08] px-3 py-2 text-[11px] font-semibold text-[#e0cb96] transition hover:bg-[#c9a961]/[0.16]"
                        >
                            {rulesAccepted ? 'Перечитать' : 'Открыть правила'}
                        </button>
                    </div>
                    {rulesError && <p className="mt-2 text-[12px] text-[#c98f87]">{rulesError}</p>}
                    {errors.rules_accepted && <p className="mt-2 text-[12px] text-[#c98f87]">{errors.rules_accepted}</p>}
                </div>

                <button
                    type="submit"
                    disabled={processing || !rulesAccepted}
                    className="btn-primary w-full py-3 disabled:cursor-not-allowed disabled:opacity-45"
                >
                    {processing ? 'Создаём дом…' : rulesAccepted ? 'Создать аккаунт' : 'Сначала примите правила'}
                </button>
            </form>

            <p className="mt-6 text-sm text-barber-muted">
                Уже с нами?{' '}
                <Link
                    href="/login"
                    className="font-medium text-signal-soft transition hover:text-signal"
                >
                    Войти в терминал
                </Link>
            </p>

            <RulesDialog
                open={rulesOpen}
                onClose={() => setRulesOpen(false)}
                onAccept={() => {
                    setRulesAccepted(true);
                    setData('rules_accepted', true);
                    setRulesError(null);
                }}
            />

            <p className="mt-6 border-t border-barber-line pt-5 text-[12.5px] leading-relaxed text-neutral-600">
                Каждый новый архитектор начинает с ¥1 000 и питомца, который от него зависит.
                Кормите его, тренируйте и не давайте сытости упасть до нуля.
            </p>
        </AuthLayout>
    );
}
