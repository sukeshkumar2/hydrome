/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        // Hydrome water palette — see constants/theme.ts (source of truth)
        primary: "#0077B6", // Deep Ocean Blue
        secondary: "#00B4D8", // Sky Blue
        accent: "#90E0EF", // Aqua Glow
        background: "#03045E", // Deep Dark Navy
        surface: "#0A1170", // Slightly lifted navy for cards
        text: "#CAF0F8", // Pure White
        muted: "#7A8CC4", // Dimmed text
        pollution: "#1A1A2E", // Murky water
        danger: "#FF5C7A", // Warning / shame
      },
      fontFamily: {
        inter: ["Inter_400Regular"],
        "inter-medium": ["Inter_500Medium"],
        "inter-semibold": ["Inter_600SemiBold"],
        "inter-bold": ["Inter_700Bold"],
      },
    },
  },
  plugins: [],
};
