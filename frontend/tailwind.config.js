/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Using Tailwind's built-in colors for better compatibility
        primary: {
          light: '#3b82f6',  // blue-500
          dark: '#60a5fa',   // blue-400
          hover: {
            light: '#2563eb', // blue-600
            dark: '#3b82f6',  // blue-500
          }
        },
        background: {
          light: '#f8fafc',  // slate-50
          dark: '#0f172a',   // slate-900
        },
        panel: {
          light: '#ffffff',  // white
          dark: '#1e293b',   // slate-800
        },
        border: {
          light: '#e2e8f0',  // slate-200
          dark: '#334155',   // slate-700
        },
        text: {
          light: '#1e293b',  // slate-800
          dark: '#f8fafc',   // slate-50
          muted: {
            light: '#64748b', // slate-500
            dark: '#94a3b8',  // slate-400
          }
        },
        hover: {
          light: '#f1f5f9',  // slate-100
          dark: '#334155',   // slate-700
        }
      },
    },
  },
  plugins: [],
}
