/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{astro,html,js,ts,jsx,tsx}"],
  darkMode: "class",
  // En pantallas táctiles, los efectos de pasar el mouse no quedan pegados al tocar.
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      animation: {
        'spin-slow': 'spin 8s linear infinite',
      },
    },
  },
  plugins: [],
};
