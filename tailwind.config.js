/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class', // Light / Dark / Auto (Auto follows the OS) — class set by PrefsContext + public/boot.js
  theme: {
    extend: {
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'Helvetica', 'Arial', 'sans-serif'],
        // SF Mono on Apple devices; falls back to the system monospace elsewhere (SF Mono cannot be bundled — Apple licence)
        mono: ['"SF Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', '"Liberation Mono"', 'monospace']
      },
      colors: {
        // Fluent / Microsoft To Do palette
        ms: { blue: '#0078D4', blueDark: '#106EBE', bg: '#F3F2F1', bgDark: '#201F1E', side: '#FAF9F8', sideDark: '#292827', card: '#FFFFFF', cardDark: '#2D2C2B', line: '#EDEBE9', lineDark: '#3B3A39', text: '#323130', sub: '#605E5C' }
      },
      boxShadow: {
        fluent: '0 0.3px 0.9px rgba(0,0,0,.108), 0 1.6px 3.6px rgba(0,0,0,.132)',
        fluent2: '0 1.2px 3.6px rgba(0,0,0,.108), 0 6.4px 14.4px rgba(0,0,0,.132)',
        fluent3: '0 4.8px 14.4px rgba(0,0,0,.18), 0 25.6px 57.6px rgba(0,0,0,.22)'
      },
      keyframes: {
        rise: { from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'none' } },
        slidein: { from: { transform: 'translateX(100%)' }, to: { transform: 'none' } },
        sheet: { from: { transform: 'translateY(100%)' }, to: { transform: 'none' } },
        load: { from: { width: '0%' }, to: { width: '100%' } },
        shake: { '0%,100%': { transform: 'none' }, '25%': { transform: 'translateX(-6px)' }, '75%': { transform: 'translateX(6px)' } }
      },
      animation: { rise: 'rise .22s ease-out both', slidein: 'slidein .22s cubic-bezier(.1,.9,.2,1) both', sheet: 'sheet .25s cubic-bezier(.1,.9,.2,1) both', shake: 'shake .3s ease-in-out 2', load: 'load 2s linear both' }
    }
  },
  plugins: []
}
