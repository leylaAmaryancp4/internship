/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#1a1814",
        paper: "#f3efe6",
        card: "#fffcf7",
        line: "#e3d9c8",
        clay: "#b84312",
        moss: "#1f6b4a"
      },
      fontFamily: {
        sans: ["var(--font-sans)", "sans-serif"],
        serif: ["var(--font-serif)", "serif"]
      },
      boxShadow: {
        card: "0 1px 0 rgba(36, 28, 22, 0.04)"
      }
    }
  },
  plugins: []
}
