import { Head, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import AuthLayout from '../../Layouts/AuthLayout';

interface VerifyEmailProps {
    status?: string | null;
}

export default function VerifyEmail({ status }: VerifyEmailProps) {
    const { post, processing } = useForm({});

    const resend = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        post('/email/verification-notification');
    };

    return (
        <AuthLayout
            eyebrow="Identity check"
            title="Verify your blueprint."
            subtitle="One last signature before the exchange opens. We sent a signed verification link to your email address."
        >
            <Head title="Verify email" />

            {status === 'verification-link-sent' && (
                <div className="mb-5 rounded-xl border border-emerald-300/20 bg-emerald-300/[0.07] px-4 py-3 text-sm text-emerald-100">
                    A fresh verification link has been sent to your email address.
                </div>
            )}

            <div className="rounded-2xl border border-white/[0.08] bg-ink-900/60 p-5">
                <div className="flex items-start gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-300/[0.07] text-cyan-200">
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-5 w-5"
                            aria-hidden="true"
                        >
                            <rect x="3" y="5" width="18" height="14" rx="2.5" />
                            <path d="m4 7 8 6 8-6" />
                        </svg>
                    </span>
                    <div>
                        <p className="text-sm font-medium text-white">
                            Check your inbox
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-400">
                            The link is time-limited and can only be used once. If it did
                            not arrive, request a new one below.
                        </p>
                    </div>
                </div>

                <div className="mt-5 rounded-xl border border-white/[0.06] bg-ink-950/50 p-3 font-mono text-[10px] leading-relaxed text-slate-500">
                    local_mail // MAIL_MAILER=log — the verification URL is written to{' '}
                    <span className="text-slate-400">storage/logs/laravel.log</span>
                </div>
            </div>

            <form onSubmit={resend} className="mt-5">
                <button
                    type="submit"
                    disabled={processing}
                    className="btn-primary w-full py-3"
                >
                    {processing ? 'Sending…' : 'Resend verification email'}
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
                        <path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v5h-5" />
                    </svg>
                </button>
            </form>

            <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/[0.06] pt-5">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-600">
                    Signed session
                </span>
                <button
                    type="button"
                    onClick={() => router.post('/logout')}
                    className="text-xs font-medium text-slate-400 transition hover:text-white"
                >
                    Log out / use another account
                </button>
            </div>
        </AuthLayout>
    );
}
