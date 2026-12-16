/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./components/**/*.{js,vue,ts}",
    "./layouts/**/*.vue",
    "./pages/**/*.vue",
    "./plugins/**/*.{js,ts}",
    "./app.vue",
  ],
  theme: {
    extend: {
      screens: {
        // Tablette de jeu : écran tactile en paysage de faible hauteur (POCO Pad 1280x754/800).
        // Un PC à souris (pointer: fine) ne bascule jamais, quelle que soit sa hauteur.
        tab: { raw: '(pointer: coarse) and (max-height: 820px)' },
      },
    },
  },
  plugins: [],
}
