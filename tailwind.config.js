/** @type {import('tailwindcss').Config} */
export default {
    content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
    theme: {
        extend: {
            colors: {
                brand: {
                    DEFAULT: '#004687',
                    container: '#1D5EA8',
                    dark: '#0B192C',
                    soft: '#EEF4FF',
                },
                surface: {
                    DEFAULT: '#F9F9FF',
                    card: '#FFFFFF',
                    low: '#F3F4F8',
                },
            },
            fontFamily: {
                sans: ['"Instrument Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
                headline: ['"Wix Madefor Display"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
                mono: ['"Source Code Pro"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
            },
        },
    },
    plugins: [],
};
