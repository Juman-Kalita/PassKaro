/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        ink: {
          50: "#F5F7FB",
          100: "#E8ECF5",
          200: "#CDD4E3",
          300: "#9AA4BD",
          400: "#6B7693",
          500: "#4A5470",
          600: "#2E3650",
          700: "#1B2238",
          800: "#101729",
          900: "#0B1220",
          950: "#070C18",
        },
        brand: {
          50: "#EEF3FF",
          100: "#D9E3FF",
          200: "#B3C7FF",
          300: "#7C9AFF",
          400: "#4A73FF",
          500: "#2755F4",
          600: "#1B3FCC",
          700: "#172F99",
          800: "#13266E",
          900: "#0F1E54",
        },
        trust: {
          50: "#ECFDF5",
          100: "#D1FAE5",
          200: "#A7F3D0",
          300: "#6EE7B7",
          400: "#34D399",
          500: "#10B981",
          600: "#059669",
          700: "#047857",
          800: "#065F46",
          900: "#064E3B",
        },
        warn: {
          400: "#FBBF24",
          500: "#F59E0B",
          600: "#D97706",
        },
        danger: {
          400: "#F87171",
          500: "#EF4444",
          600: "#DC2626",
        },
      },
      fontFamily: {
        sans: ["System"],
      },
    },
  },
  plugins: [],
};
