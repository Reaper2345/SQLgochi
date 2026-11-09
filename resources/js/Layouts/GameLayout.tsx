import { Link, router, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import type { SharedProps } from '../types';
import { formatYuan, initials } from '../lib/utils';

type IconName =
    | 'dashboard'
    | 'orders'
    | 'macros'
    | 'wheel'
    | 'auction'
    | 'market'
    | 'leaderboard'
    | 'profile'
    | 'logout'
    | 'database';

type NavItem = {
    label: string;
    shortLabel: string;
    href: string;
    icon: IconName;
};

const navigation: NavItem[] = [
    { label: 'Dashboard', shortLabel: 'Home', href: '/dashboard', icon: 'dashboard' },
    { label: 'Orders', shortLabel: 'Orders', href: '/orders', icon: 'orders' },
    { label: 'Macros', shortLabel: 'Macros', href: '/macros', icon: 'macros' },
    { label: 'Shop', shortLabel: 'Shop', href: '/shop', icon: 'market' },
    { label: 'Wheel', shortLabel: 'Wheel', href: '/wheel', icon: 'wheel' },
    { label: 'Auction', shortLabel: 'Lots', href: '/auction', icon: 'auction' },
    { label: 'Leaderboard', shortLabel: 'Board', href: '/leaderboard', icon: 'leaderboard' },
    { label: 'Profile', shortLabel: 'Profile', href: '/profile', icon: 'profile' },
];

const reportUrl = 'https://t.me/chto_tebe_ot_menya_nado_blean';
const reportLabel = 'Багрепорт: @chto_tebe_ot_menya_nado_blean';

function Icon({ name, className = 'h-5 w-5' }: { name: IconName; className?: string }) {
    const props = {
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.7,
        strokeLinecap: 'round' as const,
        strokeLinejoin: 'round' as const,
        className,
        'aria-hidden': true,
    };

    switch (name) {
        case 'dashboard':
            return (
                <svg {...props}>
                    <rect x="3" y="3" width="7" height="7" rx="1.8" />
                    <rect x="14" y="3" width="7" height="7" rx="1.8" />
                    <rect x="3" y="14" width="7" height="7" rx="1.8" />
                    <rect x="14" y="14" width="7" height="7" rx="1.8" />
                </svg>
            );
        case 'orders':
            return (
                <svg {...props}>
                    <path d="M8 4.5h8a1.5 1.5 0 0 1 1.5 1.5v14l-2.25-1.5L13 20l-2.5-1.5L8.5 20V6A1.5 1.5 0 0 1 10 4.5Z" />
                    <path d="M10.5 9h3M10.5 12.5h3" />
                </svg>
            );
        case 'macros':
            return (
                <svg {...props}>
                    <path d="M4 6.5h6l2 2h8v10.5H4z" />
                    <path d="M8.5 13.5h7M12 10.5v6" />
                </svg>
            );
        case 'auction':
            return (
                <svg {...props}>
                    <path d="M4 20h9M14.5 4.5l5 5M9.5 9.5l5 5M13 6l5 5-6.5 6.5-5-5z" />
                    <path d="M6 15l3.5 3.5" />
                </svg>
            );
        case 'wheel':
            return (
                <svg {...props}>
                    <circle cx="12" cy="12" r="8.5" />
                    <path d="M12 3.5v17M3.5 12h17M5.9 5.9l12.2 12.2M18.1 5.9L5.9 18.1" />
                </svg>
            );
        case 'market':
            return (
                <svg {...props}>
                    <path d="M4 9h16l-1.2 10.2a2 2 0 0 1-2 1.8H7.2a2 2 0 0 1-2-1.8L4 9Z" />
                    <path d="M8.5 9V7a3.5 3.5 0 1 1 7 0v2" />
                </svg>
            );
        case 'leaderboard':
            return (
                <svg {...props}>
                    <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" />
                    <path d="M7 6H4.5v2A3.5 3.5 0 0 0 8 11.5M17 6h2.5v2a3.5 3.5 0 0 1-3.5 3.5" />
                </svg>
            );
        case 'profile':
            return (
                <svg {...props}>
                    <circle cx="12" cy="8" r="3.5" />
                    <path d="M5 20.5a7 7 0 0 1 14 0" />
                </svg>
            );
        case 'logout':
            return (
                <svg {...props}>
                    <path d="M9 5H6.5A1.5 1.5 0 0 0 5 6.5v11A1.5 1.5 0 0 0 6.5 19H9" />
                    <path d="M15 8l4 4-4 4M19 12H9" />
                </svg>
            );
        case 'database':
            return (
                <svg {...props}>
                    <ellipse cx="12" cy="5.5" rx="7" ry="3" />
                    <path d="M5 5.5v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
                    <path d="M5 11.5v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
                </svg>
            );
        default:
            return null;
    }
}

function Brand() {
    return (
        <Link href="/dashboard" className="group flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-300/[0.08] text-cyan-200 shadow-glow transition group-hover:border-cyan-300/40">
                <Icon name="database" className="h-5 w-5" />
            </span>
            <span className="min-w-0">
                <span className="block truncate text-sm font-semibold tracking-wide text-white">
                    SQL TAMAGOTCHI
                </span>
                <span className="block font-mono text-[9px] uppercase tracking-[0.24em] text-slate-500">
                    Architect&apos;s Exchange
                </span>
            </span>
        </Link>
    );
}

interface GameLayoutProps {
    title: string;
    eyebrow?: string;
    subtitle?: string;
    actions?: ReactNode;
    children: ReactNode;
}

export default function GameLayout({
    title,
    eyebrow = 'Architect console',
    subtitle,
    actions,
    children,
}: GameLayoutProps) {
    const page = usePage<SharedProps>();
    const user = page.props.auth?.user ?? null;
    const flash = page.props.flash;
    const pathname = page.url.split('?')[0];
    const year = new Date().getFullYear();

    const isCurrent = (href: string) =>
        pathname === href || pathname.startsWith(`${href}/`);

    const logout = () => router.post('/logout');

    return (
        <div className="app-bg min-h-screen">
            <aside className="fixed inset-y-0 left-0 z-40 hidden w-[272px] flex-col border-r border-white/[0.07] bg-ink-950/80 backdrop-blur-xl lg:flex">
                <div className="px-5 py-6">
                    <Brand />
                </div>

                <div className="mx-4 flex items-center gap-2 rounded-lg border border-emerald-300/10 bg-emerald-300/[0.04] px-3 py-2">
                    <span className="relative flex h-1.5 w-1.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-60" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-300" />
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-emerald-200/80">
                        Exchange online
                    </span>
                    <span className="ml-auto font-mono text-[10px] text-slate-600">v0.1</span>
                </div>

                <nav className="mt-7 flex-1 overflow-y-auto px-3">
                    <p className="mono-label px-3 pb-2">Workspace</p>
                    <div className="space-y-1">
                        {navigation.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`nav-link ${isCurrent(item.href) ? 'nav-link-active' : ''}`}
                            >
                                <Icon name={item.icon} className="h-[18px] w-[18px]" />
                                <span>{item.label}</span>
                            </Link>
                        ))}
                    </div>

                    <p className="mono-label px-3 pb-2 pt-8">Session</p>
                    {user?.role === 'admin' && (
                        <Link
                            href="/admin"
                            className={`nav-link ${isCurrent('/admin') ? 'nav-link-active' : ''}`}
                        >
                            <Icon name="database" className="h-[18px] w-[18px]" />
                            <span>Admin panel</span>
                        </Link>
                    )}
                    <button
                        type="button"
                        onClick={logout}
                        className="nav-link w-full text-left"
                    >
                        <Icon name="logout" className="h-[18px] w-[18px]" />
                        <span>Log out</span>
                    </button>
                </nav>

                <div className="space-y-4 border-t border-white/[0.07] p-4">
                    <Link
                        href="/profile"
                        className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3 transition hover:border-white/[0.14] hover:bg-white/[0.04]"
                    >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-cyan-300/20 bg-cyan-300/10 text-xs font-semibold text-cyan-200">
                            {initials(user?.name ?? 'Architect')}
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-medium text-slate-200">
                                {user?.name ?? 'Architect'}
                            </span>
                            <span className="mt-0.5 block truncate font-mono text-[10px] text-slate-500">
                                {user?.email ?? 'offline'}
                            </span>
                        </span>
                        <span className="shrink-0 rounded-md bg-white/[0.05] px-2 py-1 font-mono text-[10px] text-cyan-200">
                            {formatYuan(user?.balance ?? 0)}
                        </span>
                    </Link>

                    <a
                        href={reportUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="block text-center text-[10px] leading-relaxed text-slate-600 transition hover:text-slate-400"
                    >
                        {reportLabel}
                    </a>
                </div>
            </aside>

            <div className="lg:pl-[272px]">
                <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/[0.07] bg-ink-950/85 px-4 py-3 backdrop-blur-xl lg:hidden">
                    <Brand />
                    <div className="flex items-center gap-2">
                        <span className="rounded-full border border-cyan-300/15 bg-cyan-300/[0.07] px-2.5 py-1 font-mono text-[10px] text-cyan-200">
                            {formatYuan(user?.balance ?? 0)}
                        </span>
                        <Link
                            href="/profile"
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-[10px] font-semibold text-slate-200"
                        >
                            {initials(user?.name ?? 'Architect')}
                        </Link>
                    </div>
                </header>

                <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 pb-28 pt-7 sm:px-6 lg:px-10 lg:pb-8 lg:pt-9">
                    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                        <div className="min-w-0">
                            <div className="flex items-center gap-2.5">
                                <span className="h-1 w-1 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.9)]" />
                                <p className="mono-label text-cyan-300/70">{eyebrow}</p>
                            </div>
                            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-[2.1rem]">
                                {title}
                            </h1>
                            {subtitle && (
                                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
                                    {subtitle}
                                </p>
                            )}
                        </div>
                        {actions && (
                            <div className="flex shrink-0 flex-wrap items-center gap-3">
                                {actions}
                            </div>
                        )}
                    </div>

                    {(flash?.success || flash?.error) && (
                        <div className="mt-6 space-y-2">
                            {flash.success && (
                                <div className="rounded-xl border border-emerald-300/20 bg-emerald-300/[0.07] px-4 py-3 text-sm text-emerald-100">
                                    {flash.success}
                                </div>
                            )}
                            {flash.error && (
                                <div className="rounded-xl border border-rose-300/20 bg-rose-300/[0.07] px-4 py-3 text-sm text-rose-100">
                                    {flash.error}
                                </div>
                            )}
                        </div>
                    )}

                    <main className="mt-7 flex-1">{children}</main>

                    <footer className="mt-12 flex flex-col gap-3 border-t border-white/[0.06] py-5 text-[11px] text-slate-600 sm:flex-row sm:items-center sm:justify-between">
                        <p>
                            © {year} SQL Tamagotchi · Architect&apos;s Exchange
                        </p>
                        <a
                            href={reportUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="w-fit transition hover:text-slate-300"
                        >
                            {reportLabel}
                        </a>
                    </footer>
                </div>
            </div>

            <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-ink-950/95 backdrop-blur-xl lg:hidden">
                <div className="mx-auto grid max-w-lg grid-cols-8">
                    {navigation.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`flex flex-col items-center gap-1 px-1 pb-3 pt-2.5 text-[9px] font-medium transition ${
                                isCurrent(item.href)
                                    ? 'text-cyan-200'
                                    : 'text-slate-500 hover:text-slate-300'
                            }`}
                        >
                            <span
                                className={`flex h-7 w-9 items-center justify-center rounded-lg ${
                                    isCurrent(item.href) ? 'bg-cyan-300/[0.09]' : ''
                                }`}
                            >
                                <Icon name={item.icon} className="h-[18px] w-[18px]" />
                            </span>
                            {item.shortLabel}
                        </Link>
                    ))}
                </div>
            </nav>
        </div>
    );
}
