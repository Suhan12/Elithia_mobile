/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
    theme: {
        extend: {
            colors: {
                navy: '#1B3058',
                teal: '#2DB99A',
                'mid-teal': '#1E6E78',
                'teal-light-bg': '#E6F7F4',
                danger: '#DC2626',
                'danger-light': '#FEE2E2',
                warning: '#D97706',
                'warning-light': '#FEF3C7',
                surface: '#F8FAFC',
                card: '#FFFFFF',
                border: '#E5E7EB',
                text: {
                    primary: '#1F2937',
                    secondary: '#6B7280',
                },
            },
        },
    },
    plugins: [],
}
