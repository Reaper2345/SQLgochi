/** @type {import('tailwindcss').Config} */
export default {
    content: [
        './resources/**/*.blade.php',
        './resources/**/*.js',
        './resources/**/*.ts',
        './resources/**/*.tsx',
    ],
    theme: {
        extend: {
            colors: {
                // Graphite surfaces
                ink: {
                    950: '#0a0a0a',
                    900: '#141414',
                    850: '#171717',
                    800: '#1c1c1c',
                    700: '#2a2a2a',
                },
                // Muted gold accent
                signal: {
                    DEFAULT: '#c9a961',
                    bright: '#d9b971',
                    dim: '#8a7442',
                    soft: '#e0cb96',
                },
                barber: {
                    black: '#0a0a0a',
                    panel: '#141414',
                    card: '#1c1c1c',
                    line: '#2a2a2a',
                    text: '#f5f5f5',
                    muted: '#a3a3a3',
                    gold: '#c9a961',
                    goldHover: '#d9b971',
                },
            },
            fontFamily: {
                sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
                serif: ['"Playfair Display"', 'ui-serif', 'Georgia', 'serif'],
                // The monospace look is retired: legacy `font-mono` now renders Inter.
                mono: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
            },
            letterSpacing: {
                label: '0.18em',
            },
            boxShadow: {
                panel: '0 30px 70px -40px rgba(0, 0, 0, 0.95)',
                glow: '0 0 0 1px rgba(201, 169, 97, 0.22), 0 22px 60px -30px rgba(201, 169, 97, 0.35)',
                card: '0 18px 40px -28px rgba(0, 0, 0, 0.9)',
            },
            keyframes: {
                float: {
                    '0%, 100%': { transform: 'translateY(0)' },
                    '50%': { transform: 'translateY(-6px)' },
                },
                pulseSoft: {
                    '0%, 100%': { opacity: '0.5' },
                    '50%': { opacity: '1' },
                },
                scan: {
                    '0%': { transform: 'translateY(-120%)' },
                    '100%': { transform: 'translateY(420%)' },
                },
            },
            animation: {
                float: 'float 6s ease-in-out infinite',
                'pulse-soft': 'pulseSoft 3.5s ease-in-out infinite',
                scan: 'scan 5.5s linear infinite',
            },
        },
    },
    plugins: [],
};
