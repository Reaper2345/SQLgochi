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
                ink: {
                    950: '#040a12',
                    900: '#07121e',
                    850: '#0a1826',
                    800: '#0d1d2e',
                    700: '#12283c',
                },
                signal: {
                    DEFAULT: '#5eead4',
                    bright: '#22d3ee',
                    dim: '#164e63',
                },
            },
            fontFamily: {
                sans: ['"Space Grotesk"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
                mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
            },
            boxShadow: {
                panel: '0 28px 80px -36px rgba(0, 0, 0, 0.95)',
                glow: '0 0 0 1px rgba(94, 234, 212, 0.16), 0 0 42px -14px rgba(34, 211, 238, 0.45)',
            },
            keyframes: {
                float: {
                    '0%, 100%': { transform: 'translateY(0)' },
                    '50%': { transform: 'translateY(-8px)' },
                },
                pulseSoft: {
                    '0%, 100%': { opacity: '0.55' },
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
