/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#071314",
        surface: {
          DEFAULT: "#0d2122",
          elevated: "#122c2e",
          card: "#0f2628",
          border: "#183e40",
          hover: "#173739",
        },
        ivory: {
          50: "#ffffff",
          100: "#fdfcf9",
          200: "#fbf8f2",
          300: "#f6f1e5",
          400: "#ece3d0",
          500: "#dfd2b8",
          600: "#c7b494",
        },
        teal: {
          50: "#f0fdfa",
          100: "#ccfbf1",
          200: "#99f6e4",
          300: "#5eead4",
          400: "#2dd4bf",
          500: "#14b8a6",
          600: "#0d9488",
          700: "#0f766e",
          800: "#115e59",
          900: "#134e4a",
          950: "#042f2e",
        },
        accent: {
          cyan: "#38bdf8",
          amber: "#f59e0b",
          rose: "#f43f5e",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "monospace"],
      },
      boxShadow: {
        "teal-glow": "0 0 25px -5px rgba(45, 212, 191, 0.25)",
        "teal-sm": "0 0 15px -3px rgba(45, 212, 191, 0.15)",
        "card-glass": "0 8px 32px 0 rgba(0, 0, 0, 0.37)",
      },
    },
  },
  plugins: [],
};
