import { useCallback, useEffect, useRef, useState } from 'react';

export type SkillLevel = 'perfect' | 'good' | 'miss';

interface SkillCheckModalProps {
    open: boolean;
    title?: string;
    hint?: string;
    onResult: (level: SkillLevel) => void;
    onClose: () => void;
}

const SIZE = 240;
const CENTER = SIZE / 2;
const RADIUS = 84;
const PERFECT_HALF = 12; // degrees either side of the top marker
const GOOD_HALF = 30;
const DEGREES_PER_MS = 360 / 1000; // one full circle per second

function pointOnCircle(degrees: number, radius = RADIUS): { x: number; y: number } {
    const radians = ((degrees - 90) * Math.PI) / 180;

    return {
        x: CENTER + radius * Math.cos(radians),
        y: CENTER + radius * Math.sin(radians),
    };
}

function arcPath(from: number, to: number, radius = RADIUS): string {
    const start = pointOnCircle(from, radius);
    const end = pointOnCircle(to, radius);
    const sweep = ((to - from) % 360 + 360) % 360;

    return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${sweep > 180 ? 1 : 0} 1 ${end.x} ${end.y}`;
}

/** Angular distance to the target marker at 12 o'clock. */
function distanceFromTarget(degrees: number): number {
    const normalized = ((degrees % 360) + 360) % 360;

    return Math.min(normalized, 360 - normalized);
}

function levelFor(degrees: number): SkillLevel {
    const distance = distanceFromTarget(degrees);

    if (distance <= PERFECT_HALF) {
        return 'perfect';
    }

    if (distance <= GOOD_HALF) {
        return 'good';
    }

    return 'miss';
}

const RESULT_COPY: Record<SkillLevel, { title: string; className: string }> = {
    perfect: {
        title: 'ИДЕАЛЬНО!',
        className: 'border-emerald-300/40 bg-emerald-300/[0.12] text-emerald-200',
    },
    good: {
        title: 'ХОРОШО',
        className: 'border-amber-300/40 bg-amber-300/[0.12] text-amber-200',
    },
    miss: {
        title: 'КОТ ОБИДЕЛСЯ!',
        className: 'border-rose-400/40 bg-rose-400/[0.12] text-rose-200',
    },
};

export default function SkillCheckModal({
    open,
    title = 'Skill check',
    hint = 'Нажмите ПРОБЕЛ, когда указатель в зелёной зоне',
    onResult,
    onClose,
}: SkillCheckModalProps) {
    const [angle, setAngle] = useState(0);
    const [result, setResult] = useState<SkillLevel | null>(null);
    const [reversed, setReversed] = useState(false);

    const angleRef = useRef(0);
    const directionRef = useRef(1);
    const settledRef = useRef(false);
    const frameRef = useRef<number | null>(null);
    const lastFrameRef = useRef<number | null>(null);

    const stop = useCallback(() => {
        if (frameRef.current !== null) {
            cancelAnimationFrame(frameRef.current);
            frameRef.current = null;
        }
    }, []);

    const finish = useCallback(
        (level: SkillLevel) => {
            if (settledRef.current) {
                return;
            }

            settledRef.current = true;
            stop();
            setResult(level);

            window.setTimeout(() => onResult(level), 620);
        },
        [onResult, stop],
    );

    // Reset + start the animation each time the modal opens.
    useEffect(() => {
        if (!open) {
            settledRef.current = true;
            stop();

            return;
        }

        settledRef.current = false;
        lastFrameRef.current = null;
        angleRef.current = Math.random() * 360;
        directionRef.current = Math.random() < 0.2 ? -1 : 1;

        setAngle(angleRef.current);
        setReversed(directionRef.current === -1);
        setResult(null);

        const step = (now: number) => {
            if (settledRef.current) {
                return;
            }

            if (lastFrameRef.current === null) {
                lastFrameRef.current = now;
            }

            const delta = Math.min(now - lastFrameRef.current, 64);
            lastFrameRef.current = now;
            angleRef.current =
                (angleRef.current + directionRef.current * DEGREES_PER_MS * delta + 360) % 360;
            setAngle(angleRef.current);

            frameRef.current = requestAnimationFrame(step);
        };

        frameRef.current = requestAnimationFrame(step);

        return () => {
            stop();
        };
    }, [finish, open, stop]);

    // Spacebar is the input; Escape aborts.
    useEffect(() => {
        if (!open) {
            return;
        }

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.code === 'Space' || event.key === ' ') {
                event.preventDefault();
                finish(levelFor(angleRef.current));
            }

            if (event.key === 'Escape') {
                event.preventDefault();
                settledRef.current = true;
                stop();
                onClose();
            }
        };

        window.addEventListener('keydown', onKeyDown);

        return () => window.removeEventListener('keydown', onKeyDown);
    }, [finish, onClose, open, stop]);

    if (!open) {
        return null;
    }

    const needle = pointOnCircle(angle, RADIUS - 16);
    const resultCopy = result ? RESULT_COPY[result] : null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/85 px-4 backdrop-blur-sm"
            data-testid="skill-check"
            data-angle={angle.toFixed(2)}
            data-direction={reversed ? 'ccw' : 'cw'}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label={title}
                className="panel w-full max-w-sm p-6"
            >
                <div className="flex items-center justify-between">
                    <p className="mono-label">{title}</p>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close skill check"
                        className="flex h-6 w-6 items-center justify-center rounded text-slate-500 transition hover:bg-white/[0.06] hover:text-white"
                    >
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            className="h-3 w-3"
                            aria-hidden="true"
                        >
                            <path d="M6 6l12 12M18 6L6 18" />
                        </svg>
                    </button>
                </div>

                <div className="relative mx-auto mt-4 flex justify-center">
                    <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
                        <circle
                            cx={CENTER}
                            cy={CENTER}
                            r={RADIUS}
                            fill="none"
                            stroke="rgba(148,163,184,0.16)"
                            strokeWidth={14}
                        />

                        <path
                            d={arcPath(-GOOD_HALF, -PERFECT_HALF)}
                            fill="none"
                            stroke="rgba(251,191,36,0.85)"
                            strokeWidth={14}
                            strokeLinecap="round"
                        />
                        <path
                            d={arcPath(PERFECT_HALF, GOOD_HALF)}
                            fill="none"
                            stroke="rgba(251,191,36,0.85)"
                            strokeWidth={14}
                            strokeLinecap="round"
                        />

                        <path
                            d={arcPath(-PERFECT_HALF, PERFECT_HALF)}
                            fill="none"
                            stroke="#34d399"
                            strokeWidth={16}
                            strokeLinecap="round"
                        />

                        <circle cx={CENTER} cy={CENTER} r={5} fill="rgba(148,163,184,0.35)" />

                        <line
                            x1={CENTER}
                            y1={CENTER}
                            x2={needle.x}
                            y2={needle.y}
                            stroke="#e2e8f0"
                            strokeWidth={3}
                            strokeLinecap="round"
                        />
                        <circle cx={needle.x} cy={needle.y} r={6} fill="#f8fafc" />
                    </svg>

                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-slate-500">
                            skill check
                        </span>
                    </div>
                </div>

                <div className="mt-3 text-center">
                    {resultCopy ? (
                        <p
                            className={`inline-flex rounded-lg border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] ${resultCopy.className}`}
                        >
                            {resultCopy.title}
                        </p>
                    ) : (
                        <p className="text-[11px] leading-relaxed text-slate-400">{hint}</p>
                    )}
                </div>

                <div className="mt-5 flex items-center justify-between gap-2">
                    <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-600">
                        {reversed ? 'inverted spin' : 'normal spin'}
                    </span>
                    <button
                        type="button"
                        onClick={() => finish(levelFor(angleRef.current))}
                        disabled={result !== null}
                        className="btn-primary px-4 py-2 text-xs"
                    >
                        Hit · Space
                    </button>
                </div>
            </div>
        </div>
    );
}
