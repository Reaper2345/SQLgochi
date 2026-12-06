import { useCallback, useEffect, useRef, useState } from 'react';
import { loadPreferences, skillCheckSpeedFactor } from '../../lib/preferences';

export type SkillLevel = 'perfect' | 'good' | 'miss';

export interface SkillChallenge {
    id: string;
    target: number;
    direction: 'cw' | 'ccw';
}

interface SkillCheckModalProps {
    open: boolean;
    challenge: SkillChallenge | null;
    title?: string;
    hint?: string;
    onResult: (level: SkillLevel, angle: number, challengeId: string) => void;
    onClose: () => void;
}

const SIZE = 240;
const CENTER = SIZE / 2;
const RADIUS = 86;

const PERFECT_HALF = 12; // green zone: ±12°
const GOOD_HALF = 30; // yellow zone: ±30°
const DEGREES_PER_MS = 400 / 1000; // 400°/s ≈ full circle in 0.9s
const TIME_LIMIT_MS = 5000;

const SPIN_SOUND = '/sounds/skillcheck.mp3';
const PERFECT_SOUND = '/sounds/skillcheck_perfect.mp3';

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
    const sweep = ((((to - from) % 360) + 360) % 360) || 360;

    return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${sweep > 180 ? 1 : 0} 1 ${end.x} ${end.y}`;
}

/** Smallest angular distance between two bearings, 0..180. */
function angleDistance(a: number, b: number): number {
    const diff = Math.abs((((a - b) % 360) + 360) % 360);

    return diff > 180 ? 360 - diff : diff;
}

function levelFor(needle: number, target: number): SkillLevel {
    const distance = angleDistance(needle, target);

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
        className: 'border-[#9caf8e]/60 bg-[#9caf8e]/15 text-[#b3c4a6]',
    },
    good: {
        title: 'ХОРОШО',
        className: 'border-signal/60 bg-signal/15 text-signal-soft',
    },
    miss: {
        title: 'КОТ ОБИДЕЛСЯ!',
        className: 'border-[#b57d76]/60 bg-[#b57d76]/15 text-[#c98f87]',
    },
};

export default function SkillCheckModal({
    open,
    challenge,
    title = 'Skill check',
    hint = 'Нажмите ПРОБЕЛ, когда указатель в зелёной зоне',
    onResult,
    onClose,
}: SkillCheckModalProps) {
    const [angle, setAngle] = useState(0);
    const [zoneAngle, setZoneAngle] = useState(120);
    const [result, setResult] = useState<SkillLevel | null>(null);
    const [reversed, setReversed] = useState(false);
    const [playedSound, setPlayedSound] = useState<string | null>(null);
    const [remaining, setRemaining] = useState(1);

    const angleRef = useRef(0);
    const zoneRef = useRef(120);
    const directionRef = useRef(1);
    const settledRef = useRef(false);
    const frameRef = useRef<number | null>(null);
    const lastFrameRef = useRef<number | null>(null);
    const startedAtRef = useRef<number>(0);
    const spinAudioRef = useRef<HTMLAudioElement | null>(null);
    const perfectAudioRef = useRef<HTMLAudioElement | null>(null);

    const stop = useCallback(() => {
        if (frameRef.current !== null) {
            cancelAnimationFrame(frameRef.current);
            frameRef.current = null;
        }

        if (spinAudioRef.current) {
            spinAudioRef.current.pause();
            spinAudioRef.current.currentTime = 0;
        }
    }, []);

    const playPerfectSound = useCallback(() => {
        if (!loadPreferences().sound) {
            setPlayedSound('perfect');

            return;
        }

        try {
            const audio = new Audio(PERFECT_SOUND);
            audio.volume = 0.85;
            perfectAudioRef.current = audio;
            void audio.play().catch(() => undefined);
            setPlayedSound('perfect');
        } catch {
            // Audio is a nice-to-have; never break the check because of it.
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
            setRemaining(0);

            if (level === 'perfect') {
                playPerfectSound();
            }

            window.setTimeout(() => {
                if (challenge !== null) {
                    onResult(level, angleRef.current, challenge.id);
                }
            }, 650);
        },
        [challenge, onResult, playPerfectSound, stop],
    );

    // Reset, randomise the target zone and start spinning each time it opens.
    useEffect(() => {
        if (!open || challenge === null) {
            settledRef.current = true;
            stop();
            setResult(null);
            setPlayedSound(null);

            return;
        }

        settledRef.current = false;
        lastFrameRef.current = null;
        startedAtRef.current = performance.now();

        // Target and direction come from the server-issued challenge.
        const target = challenge.target;
        zoneRef.current = target;
        setZoneAngle(target);

        angleRef.current = 0;
        setAngle(0);

        directionRef.current = challenge.direction === 'ccw' ? -1 : 1;
        setReversed(directionRef.current === -1);
        setResult(null);
        setPlayedSound(null);
        setRemaining(1);

        const prefs = loadPreferences();
        const speedFactor = skillCheckSpeedFactor(prefs);

        try {
            if (!prefs.sound) {
                throw new Error('sound disabled');
            }

            const spinAudio = new Audio(SPIN_SOUND);
            spinAudio.volume = 0.6;
            spinAudioRef.current = spinAudio;
            void spinAudio.play().catch(() => undefined);
            setPlayedSound('spin');
        } catch {
            // ignore autoplay failures
        }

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
                (angleRef.current + directionRef.current * DEGREES_PER_MS * speedFactor * delta + 360) % 360;
            setAngle(angleRef.current);

            const elapsed = now - startedAtRef.current;
            setRemaining(Math.max(0, 1 - elapsed / TIME_LIMIT_MS));

            if (elapsed >= TIME_LIMIT_MS) {
                finish('miss');

                return;
            }

            frameRef.current = requestAnimationFrame(step);
        };

        frameRef.current = requestAnimationFrame(step);

        return () => {
            stop();
        };
    }, [challenge, finish, open, stop]);

    // Spacebar is the input; Escape aborts.
    useEffect(() => {
        if (!open) {
            return;
        }

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.code === 'Space' || event.key === ' ') {
                event.preventDefault();
                finish(levelFor(angleRef.current, zoneRef.current));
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

    const needle = pointOnCircle(angle, RADIUS - 2);
    const resultCopy = result ? RESULT_COPY[result] : null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-barber-black/90 px-4 backdrop-blur-sm"
            data-testid="skill-check"
            data-angle={angle.toFixed(2)}
            data-zone={zoneAngle.toFixed(2)}
            data-direction={reversed ? 'ccw' : 'cw'}
            data-result={result ?? ''}
            data-sound={playedSound ?? ''}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label={title}
                className="panel w-full max-w-sm p-6"
            >
                <div className="flex items-center justify-between">
                    <p className="mono-label">{title}</p>
                    <div className="flex items-center gap-2">
                        {reversed && (
                            <span
                                className="flex items-center gap-1 rounded-full border border-[#b57d76]/50 bg-[#b57d76]/10 px-2 py-0.5 text-[12px] uppercase tracking-[0.12em] text-[#c98f87]"
                                data-testid="skill-check-inverted"
                            >
                                ⚠ обратно
                            </span>
                        )}
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Закрыть"
                            className="flex h-6 w-6 items-center justify-center rounded-full text-barber-muted transition hover:bg-white/[0.06] hover:text-barber-text"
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
                </div>

                <div className="relative mx-auto mt-5 flex justify-center">
                    <svg
                        width={SIZE}
                        height={SIZE}
                        viewBox={`0 0 ${SIZE} ${SIZE}`}
                        className="overflow-visible"
                        aria-hidden="true"
                    >
                        {/* outer hairline ring */}
                        <circle
                            cx={CENTER}
                            cy={CENTER}
                            r={RADIUS}
                            fill="none"
                            stroke={reversed ? 'rgba(181,125,118,0.45)' : 'rgba(245,245,245,0.28)'}
                            strokeWidth={1.5}
                        />

                        {/* good zone: faint translucent band, no hard edges */}
                        <path
                            d={arcPath(zoneAngle - GOOD_HALF, zoneAngle - PERFECT_HALF)}
                            fill="none"
                            stroke="rgba(201,169,97,0.22)"
                            strokeWidth={9}
                            strokeLinecap="butt"
                        />
                        <path
                            d={arcPath(zoneAngle + PERFECT_HALF, zoneAngle + GOOD_HALF)}
                            fill="none"
                            stroke="rgba(201,169,97,0.22)"
                            strokeWidth={9}
                            strokeLinecap="butt"
                        />

                        {/* perfect window: thin gold tick with a soft glow */}
                        <path
                            d={arcPath(zoneAngle - PERFECT_HALF, zoneAngle + PERFECT_HALF)}
                            fill="none"
                            stroke="#c9a961"
                            strokeWidth={11}
                            strokeLinecap="butt"
                            opacity={0.14}
                        />
                        <path
                            d={arcPath(zoneAngle - PERFECT_HALF, zoneAngle + PERFECT_HALF)}
                            fill="none"
                            stroke="#c9a961"
                            strokeWidth={3.5}
                            strokeLinecap="butt"
                        />

                        {/* cursor: thin white line from hub to rim */}
                        <line
                            x1={CENTER}
                            y1={CENTER}
                            x2={needle.x}
                            y2={needle.y}
                            stroke="#f5f5f5"
                            strokeWidth={2}
                            strokeLinecap="round"
                            opacity={result ? 0.35 : 1}
                        />
                        <circle cx={needle.x} cy={needle.y} r={3} fill="#f5f5f5" opacity={result ? 0.35 : 1} />
                        <circle cx={CENTER} cy={CENTER} r={2} fill="rgba(245,245,245,0.5)" />
                    </svg>
                </div>

                {/* timer bar */}
                <div className="mt-2 h-0.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                        className="h-full rounded-full bg-signal transition-[width] duration-100 ease-linear"
                        style={{ width: `${Math.round(remaining * 100)}%` }}
                    />
                </div>

                <div className="mt-3 text-center">
                    {resultCopy ? (
                        <p
                            className={`inline-flex rounded-full border px-3 py-1.5 text-[12.5px] uppercase tracking-[0.14em] ${resultCopy.className}`}
                        >
                            {resultCopy.title}
                        </p>
                    ) : (
                        <p className="text-[12.5px] leading-relaxed text-barber-muted">{hint}</p>
                    )}
                </div>

                <div className="mt-5 flex items-center justify-between gap-2">
                    <span className="text-[12px] uppercase tracking-[0.14em] text-barber-muted">
                        {reversed ? 'инверсия: против часовой' : 'по часовой стрелке'}
                    </span>
                    <button
                        type="button"
                        onClick={() => finish(levelFor(angleRef.current, zoneRef.current))}
                        disabled={result !== null}
                        className="btn-primary px-4 py-2 text-xs"
                    >
                        Пробел
                    </button>
                </div>
            </div>
        </div>
    );
}
