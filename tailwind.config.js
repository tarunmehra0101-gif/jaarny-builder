/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: '#09090b',
        ink: '#18181b',
        graphite: '#3f3f46',
        slate: '#52525b',
        steel: '#71717a',
        ash: '#a1a1aa',
        pebble: '#d4d4d8',
        fog: '#ececee',
        mist: '#f4f4f5',
        snow: '#ffffff',
        ember: '#ff5a00',
        "orchid-flash": '#fe45e2',
        // Page semantic utility colors
        "warm-canvas": '#f4f4f5',
        "stone-surface": '#ececee',
        "charcoal-primary": '#09090b',
        "parchment-card": '#ffffff',
        "ember-orange": '#ff5a00',
        midnight: '#09090b',
      },
      borderRadius: {
        cards: '36px',
        "cards-compact": '28px',
        buttons: '36px',
        inputs: '14px',
        badges: '12px',
        buttonspill: '36px',
      },
      fontFamily: {
        cosmica: ['Plus Jakarta Sans', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
