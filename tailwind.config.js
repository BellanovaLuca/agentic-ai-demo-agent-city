/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#0a0c14",
          deep: "#070810",
          50: "#1a1d2c",
        },
        paper: {
          DEFAULT: "#161826",
          raised: "#1d2033",
          edge: "#272a3f",
        },
        cream: {
          DEFAULT: "#f4ead5",
          dim: "#c4bba3",
          deep: "#a09780",
        },
        gold: {
          DEFAULT: "#d4a574",
          bright: "#f3c577",
          deep: "#a37e54",
        },
        sage: "#8ca983",
        rose: {
          DEFAULT: "#c97369",
          deep: "#a55750",
        },
        olive: "#6a7a4d",
        terracotta: "#b5654a",
        clay: "#c98c70",
        sand: "#e3c8a0",
        bone: "#d8c9a8",
      },
      fontFamily: {
        display: [
          "Fraunces",
          "ui-serif",
          "Georgia",
          "Cambria",
          "Times New Roman",
          "serif",
        ],
        mono: [
          "JetBrains Mono",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "monospace",
        ],
      },
      letterSpacing: {
        wider2: "0.18em",
        wider3: "0.24em",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "0.85" },
          "50%": { opacity: "1" },
        },
        breathe: {
          "0%, 100%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.03)" },
        },
        "path-draw": {
          "0%": { strokeDashoffset: "1000" },
          "100%": { strokeDashoffset: "0" },
        },
      },
      animation: {
        "fade-up": "fade-up 320ms cubic-bezier(0.16, 1, 0.3, 1) both",
        "pulse-soft": "pulse-soft 2.4s ease-in-out infinite",
        breathe: "breathe 4s ease-in-out infinite",
      },
      boxShadow: {
        glass: "0 24px 48px -16px rgba(0,0,0,0.55), 0 2px 4px rgba(0,0,0,0.3)",
        "glass-sm": "0 6px 18px -6px rgba(0,0,0,0.55)",
        "inset-soft": "inset 0 1px 0 rgba(255,255,255,0.05)",
        "gold-glow": "0 0 32px -4px rgba(212,165,116,0.4)",
      },
    },
  },
  plugins: [],
};
